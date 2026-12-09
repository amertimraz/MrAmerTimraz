using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EduPlatform.API.Models;

/// <summary>A public (no-login) practice attempt. Graded entirely on the server.</summary>
public class PracticeAttempt
{
    public int Id { get; set; }

    [Required, MaxLength(40)]
    public string Token { get; set; } = string.Empty;

    public int ExamNumber { get; set; }

    [Required, MaxLength(30)]
    public string Nickname { get; set; } = string.Empty;

    // JSON map { "questionIndex": chosenOptionIndex } - recorded the moment each answer is revealed.
    public string AnswersJson { get; set; } = "{}";

    public int Score { get; set; }
    public int TotalQuestions { get; set; }
    public int DurationSeconds { get; set; }

    [Column(TypeName = "boolean")]
    public bool IsFinished { get; set; }

    [Column(TypeName = "boolean")]
    public bool IsHidden { get; set; }

    [Column(TypeName = "timestamp without time zone")]
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;

    [Column(TypeName = "timestamp without time zone")]
    public DateTime? FinishedAt { get; set; }
}
