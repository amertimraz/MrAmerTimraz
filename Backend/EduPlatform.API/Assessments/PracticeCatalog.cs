using System.Text.Json;

namespace EduPlatform.API.Assessments;

public record PracticeQuestion(string Text, List<string> Options, int Answer, List<string> Explanations);
public record PracticeExam(int Number, string Title, List<PracticeQuestion> Questions);

/// <summary>Public practice exams, loaded once from ReviewContent/*.json (shipped with the app).</summary>
public class PracticeCatalog
{
    private class RawQ { public string Text { get; set; } = ""; public List<string> Options { get; set; } = new(); public int Answer { get; set; } public List<string> Explanations { get; set; } = new(); }
    private class RawExam { public string Title { get; set; } = ""; public int Order { get; set; } public List<RawQ> Questions { get; set; } = new(); }

    private readonly Dictionary<int, PracticeExam> _exams = new();

    public PracticeCatalog(IWebHostEnvironment env, ILogger<PracticeCatalog> log)
    {
        var dir = Path.Combine(env.ContentRootPath, "ReviewContent");
        if (!Directory.Exists(dir)) { log.LogWarning("Practice content folder not found: {Dir}", dir); return; }
        var opts = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
        foreach (var file in Directory.GetFiles(dir, "*.json").OrderBy(f => f))
        {
            try
            {
                var raw = JsonSerializer.Deserialize<RawExam>(File.ReadAllText(file), opts);
                if (raw == null || raw.Questions.Count == 0) continue;
                _exams[raw.Order] = new PracticeExam(raw.Order, raw.Title,
                    raw.Questions.Select(q => new PracticeQuestion(q.Text, q.Options, q.Answer, q.Explanations)).ToList());
            }
            catch (Exception ex) { log.LogError(ex, "Bad practice content file {File}", file); }
        }
    }

    public IEnumerable<PracticeExam> All => _exams.Values.OrderBy(e => e.Number);
    public PracticeExam? Get(int number) => _exams.TryGetValue(number, out var e) ? e : null;
}
