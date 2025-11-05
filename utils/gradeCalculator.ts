export interface GradeSummary {
  average: number;
  max: number;
  min: number;
  grade: string;
  predicate: string;
}

export interface GradeScale {
  minScore: number;
  maxScore: number;
  grade: string;
  predicate: string;
}

// Default grade scale for Indonesian elementary schools
export const defaultGradeScales: GradeScale[] = [
  { minScore: 90, maxScore: 100, grade: "A", predicate: "Sangat Baik" },
  { minScore: 80, maxScore: 89, grade: "B", predicate: "Baik" },
  { minScore: 70, maxScore: 79, grade: "C", predicate: "Cukup" },
  { minScore: 60, maxScore: 69, grade: "D", predicate: "Kurang" },
  { minScore: 0, maxScore: 59, grade: "E", predicate: "Sangat Kurang" },
];

/**
 * Calculate grade summary from an array of scores
 */
export function calculateGradeSummary(
  scores: number[],
  gradeScales: GradeScale[] = defaultGradeScales
): GradeSummary {
  if (scores.length === 0) {
    return {
      average: 0,
      max: 0,
      min: 0,
      grade: "N/A",
      predicate: "Tidak Ada Data",
    };
  }

  const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const max = Math.max(...scores);
  const min = Math.min(...scores);

  const gradeScale = findGradeScale(average, gradeScales);

  return {
    average: Math.round(average * 100) / 100, // Round to 2 decimal places
    max,
    min,
    grade: gradeScale.grade,
    predicate: gradeScale.predicate,
  };
}

/**
 * Find the appropriate grade scale for a given score
 */
export function findGradeScale(
  score: number,
  gradeScales: GradeScale[] = defaultGradeScales
): GradeScale {
  const scale = gradeScales.find(
    (scale) => score >= scale.minScore && score <= scale.maxScore
  );

  return (
    scale || {
      minScore: 0,
      maxScore: 100,
      grade: "N/A",
      predicate: "Tidak Ada",
    }
  );
}

/**
 * Calculate weighted average for scores with different weights
 */
export function calculateWeightedAverage(
  scoresWithWeights: { score: number; weight: number }[]
): number {
  if (scoresWithWeights.length === 0) return 0;

  const totalWeight = scoresWithWeights.reduce(
    (sum, item) => sum + item.weight,
    0
  );

  if (totalWeight === 0) return 0;

  const weightedSum = scoresWithWeights.reduce(
    (sum, item) => sum + item.score * item.weight,
    0
  );

  return Math.round((weightedSum / totalWeight) * 100) / 100;
}

/**
 * Group scores by scope (Knowledge, Skills, Attitude)
 */
export function groupScoresByScope(
  objectives: Array<{
    id: string;
    scope: string;
    code: string;
    description: string;
    weight: number;
  }>,
  scores: Record<string, number>
): Record<string, Array<{ score: number; weight: number }>> {
  const grouped: Record<string, Array<{ score: number; weight: number }>> = {};

  for (const objective of objectives) {
    const score = scores[objective.id];
    if (score !== undefined) {
      if (!grouped[objective.scope]) {
        grouped[objective.scope] = [];
      }
      grouped[objective.scope].push({
        score,
        weight: objective.weight,
      });
    }
  }

  return grouped;
}

/**
 * Calculate comprehensive grade breakdown by scope
 */
export function calculateGradeBreakdown(
  objectives: Array<{
    id: string;
    scope: string;
    code: string;
    description: string;
    weight: number;
  }>,
  scores: Record<string, number>,
  gradeScales: GradeScale[] = defaultGradeScales
): {
  overall: GradeSummary;
  byScope: Record<string, GradeSummary>;
  details: Array<{
    id: string;
    scope: string;
    code: string;
    description: string;
    score: number;
    grade: string;
    predicate: string;
  }>;
} {
  const groupedScores = groupScoresByScope(objectives, scores);
  const byScope: Record<string, GradeSummary> = {};

  // Calculate for each scope
  for (const [scope, scoreData] of Object.entries(groupedScores)) {
    const scores = scoreData.map((item) => item.score);
    byScope[scope] = calculateGradeSummary(scores, gradeScales);
  }

  // Calculate overall
  const allScores = Object.values(scores);
  const overall = calculateGradeSummary(allScores, gradeScales);

  // Generate details
  const details = objectives.map((objective) => {
    const score = scores[objective.id];
    const gradeScale = score
      ? findGradeScale(score, gradeScales)
      : { grade: "N/A", predicate: "Belum Dinilai" };

    return {
      id: objective.id,
      scope: objective.scope,
      code: objective.code,
      description: objective.description,
      score: score || 0,
      grade: gradeScale.grade,
      predicate: gradeScale.predicate,
    };
  });

  return {
    overall,
    byScope,
    details,
  };
}

/**
 * Validate if a score is within acceptable range
 */
export function isValidScore(score: number): boolean {
  return Number.isFinite(score) && score >= 0 && score <= 100;
}

/**
 * Normalize score to 0-100 range
 */
export function normalizeScore(score: number, maxPossibleScore: number): number {
  if (maxPossibleScore <= 0) return 0;
  const normalized = (score / maxPossibleScore) * 100;
  return Math.min(100, Math.max(0, normalized));
}

/**
 * Calculate class statistics for a subject
 */
export function calculateClassStatistics(
  studentSummaries: Array<{
    studentId: string;
    studentName: string;
    averageScore: number;
    grade: string;
  }>
): {
  classAverage: number;
  classMax: number;
  classMin: number;
  gradeDistribution: Record<string, number>;
  topPerformers: Array<{ studentName: string; score: number }>;
  needsImprovement: Array<{ studentName: string; score: number }>;
} {
  if (studentSummaries.length === 0) {
    return {
      classAverage: 0,
      classMax: 0,
      classMin: 0,
      gradeDistribution: {},
      topPerformers: [],
      needsImprovement: [],
    };
  }

  const scores = studentSummaries.map((s) => Number(s.averageScore));
  const classAverage = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const classMax = Math.max(...scores);
  const classMin = Math.min(...scores);

  // Grade distribution
  const gradeDistribution: Record<string, number> = {};
  for (const summary of studentSummaries) {
    gradeDistribution[summary.grade] = (gradeDistribution[summary.grade] || 0) + 1;
  }

  // Top performers (>= 80)
  const topPerformers = studentSummaries
    .filter((s) => s.averageScore >= 80)
    .sort((a, b) => b.averageScore - a.averageScore)
    .slice(0, 5)
    .map((s) => ({ studentName: s.studentName, score: s.averageScore }));

  // Needs improvement (< 70)
  const needsImprovement = studentSummaries
    .filter((s) => s.averageScore < 70)
    .sort((a, b) => a.averageScore - b.averageScore)
    .slice(0, 5)
    .map((s) => ({ studentName: s.studentName, score: s.averageScore }));

  return {
    classAverage: Math.round(classAverage * 100) / 100,
    classMax,
    classMin,
    gradeDistribution,
    topPerformers,
    needsImprovement,
  };
}