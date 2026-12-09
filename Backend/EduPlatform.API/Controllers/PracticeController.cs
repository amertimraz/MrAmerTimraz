using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using EduPlatform.API.Assessments;
using EduPlatform.API.Data;
using EduPlatform.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace EduPlatform.API.Controllers;

/// <summary>Public, login-free practice exams with server-side grading and a leaderboard.</summary>
[ApiController]
[Route("api/practice")]
public class PracticeController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly PracticeCatalog _catalog;

    public PracticeController(AppDbContext db, PracticeCatalog catalog) { _db = db; _catalog = catalog; }

    public record StartDto(string? Nickname, int Exam);
    public record AnswerDto(string? Token, int Question, int Option);
    public record FinishDto(string? Token);

    // Blocked fragments (checked after normalising the nickname: lowercase, no spaces/diacritics/punctuation).
    private static readonly string[] Blocked =
    {
        "كس", "طيز", "زب", "شرموط", "عرص", "متناك", "منيك", "نيك", "قحب", "خول", "ابن الكلب", "ابنالكلب", "كلب", "حمار", "غبي", "زبي", "بزاز", "سكس", "شاذ",
        "fuck", "shit", "bitch", "dick", "pussy", "sex", "porn", "nazi", "hitler", "admin", "teacher", "عامر", "مستر", "المدرس"
    };

    private static string Normalize(string s)
    {
        var d = s.Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder();
        foreach (var c in d)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark) continue;
            if (char.IsLetterOrDigit(c)) sb.Append(char.ToLowerInvariant(c));
        }
        return sb.ToString().Replace('أ', 'ا').Replace('إ', 'ا').Replace('آ', 'ا').Replace('ة', 'ه').Replace('ى', 'ي');
    }

    private static string? ValidateNickname(string? raw, out string clean)
    {
        clean = Regex.Replace((raw ?? "").Trim(), @"\s+", " ");
        if (clean.Length < 2 || clean.Length > 20) return "اكتب اسم مستعار من 2 إلى 20 حرف";
        if (Regex.IsMatch(clean, @"[<>/\\@:{}\[\]]|https?|www\.|\.com", RegexOptions.IgnoreCase)) return "الاسم المستعار فيه رموز غير مسموحة";
        var norm = Normalize(clean);
        if (norm.Length < 2) return "اكتب اسم مستعار بحروف";
        if (Regex.Matches(clean, @"\d").Count >= 5) return "ممنوع كتابة أرقام تليفون، اكتب اسم مستعار فقط";
        var tokens = Regex.Split(clean, @"\s+").Select(Normalize).ToList();
        foreach (var b in Blocked)
        {
            var nb = Normalize(b);
            if (nb.Length < 2) continue;
            // Very short words only count as whole words (so "مكسب" isn't caught by "كس").
            var hit = nb.Length <= 3 ? tokens.Contains(nb) : norm.Contains(nb);
            if (hit) return "اختار اسم مستعار تاني من فضلك";
        }
        return null;
    }

    [HttpGet("exams")]
    [AllowAnonymous]
    public IActionResult Exams() => Ok(_catalog.All.Select(e => new { number = e.Number, title = e.Title, questionCount = e.Questions.Count }));

    /// <summary>Exam numbers this nickname has finished (drives the lock icons).</summary>
    [HttpGet("progress")]
    [AllowAnonymous]
    public async Task<IActionResult> Progress([FromQuery] string nickname = "")
    {
        var nick = Regex.Replace((nickname ?? "").Trim(), @"\s+", " ");
        if (nick.Length < 2) return Ok(Array.Empty<int>());
        return Ok(await _db.PracticeAttempts.Where(a => a.IsFinished && a.Nickname == nick).Select(a => a.ExamNumber).Distinct().ToListAsync());
    }

    [HttpPost("start")]
    [AllowAnonymous]
    [EnableRateLimiting("practice")]
    public async Task<IActionResult> Start(StartDto dto)
    {
        var err = ValidateNickname(dto.Nickname, out var nick);
        if (err != null) return BadRequest(err);
        var exam = _catalog.Get(dto.Exam);
        if (exam == null) return NotFound("الاختبار غير موجود");

        // Exams unlock in order: the previous one must have been finished under this nickname.
        var prev = _catalog.All.Where(e => e.Number < exam.Number).Select(e => e.Number).DefaultIfEmpty(0).Max();
        if (prev > 0 && !await _db.PracticeAttempts.AnyAsync(a => a.IsFinished && a.Nickname == nick && a.ExamNumber == prev))
            return BadRequest("لازم تحل الاختبار اللي قبله الأول عشان يفتح الاختبار ده");

        var attempt = new PracticeAttempt
        {
            Token = Guid.NewGuid().ToString("N"),
            ExamNumber = exam.Number,
            Nickname = nick,
            TotalQuestions = exam.Questions.Count,
            StartedAt = DateTime.UtcNow
        };
        _db.PracticeAttempts.Add(attempt);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            token = attempt.Token,
            title = exam.Title,
            questions = exam.Questions.Select(q => new { text = q.Text, options = q.Options })
        });
    }

    [HttpPost("answer")]
    [AllowAnonymous]
    public async Task<IActionResult> Answer(AnswerDto dto)
    {
        var attempt = await _db.PracticeAttempts.FirstOrDefaultAsync(a => a.Token == dto.Token);
        if (attempt == null || attempt.IsFinished) return NotFound("المحاولة غير موجودة أو انتهت");
        var exam = _catalog.Get(attempt.ExamNumber);
        if (exam == null || dto.Question < 0 || dto.Question >= exam.Questions.Count) return BadRequest();
        var q = exam.Questions[dto.Question];
        if (dto.Option < 0 || dto.Option >= q.Options.Count) return BadRequest();

        var answers = JsonSerializer.Deserialize<Dictionary<string, int>>(attempt.AnswersJson) ?? new();
        var key = dto.Question.ToString();
        // First answer wins - re-sending can't change a recorded answer.
        if (!answers.TryGetValue(key, out var chosen))
        {
            chosen = dto.Option;
            answers[key] = chosen;
            attempt.AnswersJson = JsonSerializer.Serialize(answers);
            await _db.SaveChangesAsync();
        }
        return Ok(new { chosen, correct = q.Answer, isCorrect = chosen == q.Answer, explanations = q.Explanations });
    }

    [HttpPost("finish")]
    [AllowAnonymous]
    public async Task<IActionResult> Finish(FinishDto dto)
    {
        var attempt = await _db.PracticeAttempts.FirstOrDefaultAsync(a => a.Token == dto.Token);
        if (attempt == null) return NotFound("المحاولة غير موجودة");
        var exam = _catalog.Get(attempt.ExamNumber);
        if (exam == null) return NotFound();

        if (!attempt.IsFinished)
        {
            var answers = JsonSerializer.Deserialize<Dictionary<string, int>>(attempt.AnswersJson) ?? new();
            attempt.Score = answers.Count(kv => int.TryParse(kv.Key, out var i) && i >= 0 && i < exam.Questions.Count && exam.Questions[i].Answer == kv.Value);
            attempt.FinishedAt = DateTime.UtcNow;
            attempt.DurationSeconds = (int)Math.Min((attempt.FinishedAt.Value - attempt.StartedAt).TotalSeconds, 6 * 3600);
            attempt.IsFinished = true;
            await _db.SaveChangesAsync();
        }

        var rank = await _db.PracticeAttempts.CountAsync(a => a.IsFinished && !a.IsHidden && a.ExamNumber == attempt.ExamNumber &&
            (a.Score > attempt.Score || (a.Score == attempt.Score && a.DurationSeconds < attempt.DurationSeconds))) + 1;
        return Ok(new { score = attempt.Score, total = attempt.TotalQuestions, durationSeconds = attempt.DurationSeconds, rank, nickname = attempt.Nickname });
    }

    [HttpGet("leaderboard")]
    [AllowAnonymous]
    public async Task<IActionResult> Leaderboard([FromQuery] int exam = 0, [FromQuery] string period = "all")
    {
        var q = _db.PracticeAttempts.Where(a => a.IsFinished && !a.IsHidden);
        if (exam > 0) q = q.Where(a => a.ExamNumber == exam);
        if (period == "week")
        {
            var since = DateTime.UtcNow.AddDays(-7);
            q = q.Where(a => a.FinishedAt >= since);
        }
        var rows = await q.OrderByDescending(a => a.Score).ThenBy(a => a.DurationSeconds).Take(300)
            .Select(a => new { a.Nickname, a.Score, a.TotalQuestions, a.DurationSeconds, a.ExamNumber }).ToListAsync();
        // One line per nickname (their best attempt).
        var top = rows.GroupBy(r => r.Nickname.ToLowerInvariant()).Select(g => g.First()).Take(20)
            .Select(r => new { nickname = r.Nickname, score = r.Score, total = r.TotalQuestions, durationSeconds = r.DurationSeconds, exam = r.ExamNumber });
        return Ok(top);
    }

    // ---- admin ----
    [HttpGet("admin/attempts")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AdminList()
        => Ok(await _db.PracticeAttempts.Where(a => a.IsFinished).OrderByDescending(a => a.FinishedAt).Take(300)
            .Select(a => new { a.Id, a.Nickname, a.ExamNumber, a.Score, a.TotalQuestions, a.DurationSeconds, a.IsHidden, a.FinishedAt }).ToListAsync());

    [HttpDelete("admin/attempts/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AdminDelete(int id)
    {
        var a = await _db.PracticeAttempts.FindAsync(id);
        if (a == null) return NotFound();
        _db.PracticeAttempts.Remove(a);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("admin/nickname/{nickname}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AdminDeleteNick(string nickname)
    {
        var rows = _db.PracticeAttempts.Where(a => a.Nickname == nickname);
        var n = await rows.CountAsync();
        _db.PracticeAttempts.RemoveRange(rows);
        await _db.SaveChangesAsync();
        return Ok(new { deleted = n });
    }
}
