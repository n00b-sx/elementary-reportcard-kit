<<<<<<< HEAD
export * from "@/utils/gradeCalculator";

=======
import { z } from "zod";

// Types for grade calculation
export interface GradeScale {
  id: string;
  name: string;
  minScore: number;
  maxScore: number;
  grade: string;
  predicate: string;
}

export interface GradeData {
  studentId: string;
  objectiveId: string;
  score: number;
  weight?: number;
}

export interface GradeSummary {
  studentId: string;
  subjectId: string;
  academicTerm: string;
  averageScore: number;
  maxScore: number;
  minScore: number;
  grade: string;
  predicate: string;
}

export interface ClassStatistics {
  totalStudents: number;
  classAverage: number;
  highestScore: number;
  lowestScore: number;
  gradeDistribution: Record<string, number>;
  passingRate: number;
}

/**
 * Calculate basic statistics from an array of scores
 */
export function calculateBasicStats(scores: number[]) {
  if (!scores || scores.length === 0) {
    return {
      average: 0,
      max: 0,
      min: 0,
      count: 0,
      sum: 0,
    };
  }

  const validScores = scores.filter(score => !isNaN(score) && score >= 0 && score <= 100);

  if (validScores.length === 0) {
    return {
      average: 0,
      max: 0,
      min: 0,
      count: 0,
      sum: 0,
    };
  }

  const sum = validScores.reduce((acc, score) => acc + score, 0);
  const average = sum / validScores.length;
  const max = Math.max(...validScores);
  const min = Math.min(...validScores);

  return {
    average: Math.round(average * 100) / 100, // Round to 2 decimal places
    max: Math.round(max * 100) / 100,
    min: Math.round(min * 100) / 100,
    count: validScores.length,
    sum: Math.round(sum * 100) / 100,
  };
}

/**
 * Calculate weighted average from grades with weights
 */
export function calculateWeightedAverage(grades: Array<{ score: number; weight: number }>) {
  if (!grades || grades.length === 0) {
    return 0;
  }

  const validGrades = grades.filter(grade =>
    !isNaN(grade.score) &&
    !isNaN(grade.weight) &&
    grade.score >= 0 &&
    grade.score <= 100 &&
    grade.weight > 0
  );

  if (validGrades.length === 0) {
    return 0;
  }

  const totalWeight = validGrades.reduce((acc, grade) => acc + grade.weight, 0);
  const weightedSum = validGrades.reduce((acc, grade) => acc + (grade.score * grade.weight), 0);

  return Math.round((weightedSum / totalWeight) * 100) / 100;
}

/**
 * Find the appropriate grade scale based on score
 */
export function findGradeScale(score: number, gradeScales: GradeScale[]): GradeScale | null {
  if (!gradeScales || gradeScales.length === 0) {
    return null;
  }

  // Find the grade scale where the score falls within the range
  const matchingScale = gradeScales.find(scale =>
    score >= scale.minScore && score <= scale.maxScore
  );

  return matchingScale || null;
}

/**
 * Calculate grade and predicate from score using grade scales
 */
export function calculateGradeAndPredicate(score: number, gradeScales: GradeScale[]) {
  const gradeScale = findGradeScale(score, gradeScales);

  return {
    grade: gradeScale?.grade || "N/A",
    predicate: gradeScale?.predicate || "Not Available",
    scale: gradeScale,
  };
}

/**
 * Calculate comprehensive grade summary for a student
 */
export function calculateStudentSummary(
  studentGrades: GradeData[],
  objectives: Array<{ id: string; weight: number }>,
  gradeScales: GradeScale[],
  academicTerm: string,
  subjectId: string,
  studentId: string
): GradeSummary {
  // Map grades by objective ID
  const gradesByObjective = new Map<string, number>();
  studentGrades.forEach(grade => {
    gradesByObjective.set(grade.objectiveId, grade.score);
  });

  // Calculate weighted average using objectives as weights
  const weightedGrades: Array<{ score: number; weight: number }> = [];
  objectives.forEach(objective => {
    const score = gradesByObjective.get(objective.id);
    if (score !== undefined) {
      weightedGrades.push({
        score,
        weight: objective.weight,
      });
    }
  });

  const averageScore = calculateWeightedAverage(weightedGrades);
  const scores = studentGrades.map(g => g.score);
  const basicStats = calculateBasicStats(scores);

  const { grade, predicate } = calculateGradeAndPredicate(averageScore, gradeScales);

  return {
    studentId,
    subjectId,
    academicTerm,
    averageScore,
    maxScore: basicStats.max,
    minScore: basicStats.min,
    grade,
    predicate,
  };
}

/**
 * Calculate class statistics for all students
 */
export function calculateClassStatistics(
  studentSummaries: GradeSummary[],
  gradeScales: GradeScale[],
  passingScore: number = 70
): ClassStatistics {
  if (!studentSummaries || studentSummaries.length === 0) {
    return {
      totalStudents: 0,
      classAverage: 0,
      highestScore: 0,
      lowestScore: 0,
      gradeDistribution: {},
      passingRate: 0,
    };
  }

  const scores = studentSummaries.map(summary => summary.averageScore);
  const basicStats = calculateBasicStats(scores);

  // Calculate grade distribution
  const gradeDistribution: Record<string, number> = {};
  studentSummaries.forEach(summary => {
    const grade = summary.grade;
    gradeDistribution[grade] = (gradeDistribution[grade] || 0) + 1;
  });

  // Calculate passing rate
  const passingStudents = studentSummaries.filter(summary =>
    summary.averageScore >= passingScore
  ).length;
  const passingRate = Math.round((passingStudents / studentSummaries.length) * 100);

  return {
    totalStudents: studentSummaries.length,
    classAverage: basicStats.average,
    highestScore: basicStats.max,
    lowestScore: basicStats.min,
    gradeDistribution,
    passingRate,
  };
}

/**
 * Validate grade input against constraints
 */
export function validateGradeInput(score: number, gradeScales?: GradeScale[]) {
  const errors: string[] = [];

  if (typeof score !== 'number' || isNaN(score)) {
    errors.push('Score must be a valid number');
    return { isValid: false, errors };
  }

  if (score < 0) {
    errors.push('Score cannot be negative');
  }

  if (score > 100) {
    errors.push('Score cannot exceed 100');
  }

  // Optional: Check against grade scales
  if (gradeScales && gradeScales.length > 0) {
    const scale = findGradeScale(score, gradeScales);
    if (!scale) {
      errors.push('Score does not fall within any defined grade scale');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Generate grade distribution data for charts
 */
export function generateGradeDistributionData(gradeDistribution: Record<string, number>) {
  const labels = Object.keys(gradeDistribution).sort();
  const data = labels.map(grade => gradeDistribution[grade]);

  return {
    labels,
    data,
    totalCount: data.reduce((sum, count) => sum + count, 0),
  };
}

/**
 * Calculate student rank within a class
 */
export function calculateStudentRank(
  studentSummary: GradeSummary,
  allSummaries: GradeSummary[]
): { rank: number; totalStudents: number; percentile: number } {
  if (!allSummaries || allSummaries.length === 0) {
    return { rank: 0, totalStudents: 0, percentile: 0 };
  }

  // Sort all summaries by average score in descending order
  const sortedSummaries = [...allSummaries].sort((a, b) => b.averageScore - a.averageScore);

  // Find the student's position
  const studentIndex = sortedSummaries.findIndex(summary => summary.studentId === studentSummary.studentId);

  if (studentIndex === -1) {
    return { rank: 0, totalStudents: allSummaries.length, percentile: 0 };
  }

  const rank = studentIndex + 1;
  const percentile = Math.round(((allSummaries.length - rank) / allSummaries.length) * 100);

  return {
    rank,
    totalStudents: allSummaries.length,
    percentile,
  };
}

/**
 * Calculate improvement between two academic terms
 */
export function calculateImprovement(
  previousSummary: GradeSummary | null,
  currentSummary: GradeSummary
): { improvement: number; improved: boolean; percentageChange: number } {
  if (!previousSummary) {
    return { improvement: 0, improved: false, percentageChange: 0 };
  }

  const improvement = currentSummary.averageScore - previousSummary.averageScore;
  const improved = improvement > 0;
  const percentageChange = previousSummary.averageScore > 0
    ? Math.round((improvement / previousSummary.averageScore) * 100)
    : 0;

  return {
    improvement: Math.round(improvement * 100) / 100,
    improved,
    percentageChange,
  };
}

/**
 * Format score for display
 */
export function formatScore(score: number, decimals: number = 2): string {
  if (typeof score !== 'number' || isNaN(score)) {
    return 'N/A';
  }
  return score.toFixed(decimals);
}

/**
 * Get color based on score (for UI indicators)
 */
export function getScoreColor(score: number): string {
  if (score >= 90) return 'text-green-600';
  if (score >= 80) return 'text-blue-600';
  if (score >= 70) return 'text-yellow-600';
  if (score >= 60) return 'text-orange-600';
  return 'text-red-600';
}

/**
 * Get background color class based on score
 */
export function getScoreBgColor(score: number): string {
  if (score >= 90) return 'bg-green-100 text-green-800';
  if (score >= 80) return 'bg-blue-100 text-blue-800';
  if (score >= 70) return 'bg-yellow-100 text-yellow-800';
  if (score >= 60) return 'bg-orange-100 text-orange-800';
  return 'bg-red-100 text-red-800';
}
>>>>>>> ce793340ac7a112bf820fe6d4b0ffe1d37adbc32
