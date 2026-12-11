import type { TopicPriority } from '../types/planner';

export interface PriorityThresholds {
  highMinFrequency: number;
  mediumMinFrequency: number;
}

export const DEFAULT_PRIORITY_THRESHOLDS: PriorityThresholds = {
  highMinFrequency: 3,
  mediumMinFrequency: 1,
};

export function calculateTopicPriority(
  frequency: number,
  thresholds: PriorityThresholds = DEFAULT_PRIORITY_THRESHOLDS
): TopicPriority {
  if (frequency >= thresholds.highMinFrequency) {
    return 'High';
  }
  if (frequency >= thresholds.mediumMinFrequency) {
    return 'Medium';
  }
  return 'Low';
}
