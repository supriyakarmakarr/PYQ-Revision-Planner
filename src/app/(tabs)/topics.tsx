import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AppButton } from '@/components/AppButton';
import { EmptyStateCard } from '@/components/EmptyStateCard';
import { ScreenContainer } from '@/components/ScreenContainer';
import { Palette, Radius, Spacing } from '@/constants/palette';
import { usePlanner } from '@/hooks/usePlanner';
import type { TopicFrequency, TopicPriority } from '@/types/planner';

type PriorityFilter = 'All' | TopicPriority;
type SortMode = 'frequency_desc' | 'module_order';

function PriorityBadge({ priority }: { priority: TopicPriority }) {
  const badgeStyle =
    priority === 'High'
      ? styles.badgeHigh
      : priority === 'Medium'
        ? styles.badgeMedium
        : styles.badgeLow;

  const textStyle =
    priority === 'High'
      ? styles.badgeTextHigh
      : priority === 'Medium'
        ? styles.badgeTextMedium
        : styles.badgeTextLow;

  return (
    <View style={[styles.priorityBadge, badgeStyle]}>
      <Text style={[styles.priorityBadgeText, textStyle]}>{priority}</Text>
    </View>
  );
}

export default function TopicsScreen() {
  const router = useRouter();
  const {
    isLoading,
    isAnalyzing,
    error,
    syllabus,
    pyqs,
    analysisResult,
    runTopicAnalysis,
  } = usePlanner();

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<PriorityFilter>('All');
  const [sortMode, setSortMode] = useState<SortMode>('frequency_desc');
  const [showAllTopics, setShowAllTopics] = useState(false);

  const hasInputs = Boolean(syllabus && pyqs.length >= 2);

  const maxFrequency = useMemo(() => {
    if (!analysisResult || analysisResult.topicFrequencies.length === 0) {
      return 1;
    }
    return Math.max(
      1,
      ...analysisResult.topicFrequencies.map((t) => t.frequency)
    );
  }, [analysisResult]);

  const filteredTopics = useMemo(() => {
    if (!analysisResult) {
      return [];
    }

    const q = searchQuery.trim().toLowerCase();
    const orderLookup = new Map(
      analysisResult.hierarchy.topics.map((t) => [t.id, t.orderIndex])
    );

    const list = analysisResult.topicFrequencies.filter((item) => {
      if (filter !== 'All' && item.priority !== filter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.topicName.toLowerCase().includes(q) ||
        item.moduleName.toLowerCase().includes(q)
      );
    });

    if (sortMode === 'frequency_desc') {
      return [...list].sort((a, b) => {
        if (b.frequency !== a.frequency) {
          return b.frequency - a.frequency;
        }
        return (orderLookup.get(a.topicId) ?? 0) - (orderLookup.get(b.topicId) ?? 0);
      });
    }

    return [...list].sort(
      (a, b) => (orderLookup.get(a.topicId) ?? 0) - (orderLookup.get(b.topicId) ?? 0)
    );
  }, [analysisResult, searchQuery, filter, sortMode]);

  const displayedTopics = useMemo(() => {
    if (showAllTopics || searchQuery.trim().length > 0 || filter !== 'All') {
      return filteredTopics;
    }
    return filteredTopics.slice(0, 10);
  }, [filteredTopics, showAllTopics, searchQuery, filter]);

  if (isLoading || isAnalyzing) {
    return (
      <ScreenContainer scrollable={false} contentStyle={styles.centeredState}>
        <ActivityIndicator size="large" color={Palette.primary} />
        <Text style={styles.stateText}>
          {isAnalyzing
            ? 'Analyzing syllabus and PYQ concepts...'
            : 'Loading topic analysis...'}
        </Text>
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer scrollable={false} contentStyle={styles.centeredState}>
        <EmptyStateCard
          iconName="alert-circle-outline"
          title="Analysis Unavailable"
          description={error}
          actionLabel="Retry"
          actionIconName="refresh"
          onActionPress={() => void runTopicAnalysis()}
        />
      </ScreenContainer>
    );
  }

  if (!hasInputs) {
    return (
      <ScreenContainer>
        <View style={styles.headerBlock}>
          <Text style={styles.heading}>Top Repeated Topics</Text>
          <Text style={styles.subheading}>
            Analyze your syllabus against previous years&apos; papers to find
            frequently tested concepts.
          </Text>
        </View>

        <EmptyStateCard
          iconName="bar-chart-outline"
          title="Add Syllabus & PYQs First"
          description="Save your complete syllabus and at least 2 PYQ papers to extract topics, verify question evidence, and calculate accurate frequencies."
          actionLabel="Add Syllabus & PYQs"
          actionIconName="add-circle-outline"
          onActionPress={() => router.push('/add-syllabus')}
        />
      </ScreenContainer>
    );
  }

  if (!analysisResult) {
    return (
      <ScreenContainer>
        <View style={styles.headerBlock}>
          <Text style={styles.heading}>Top Repeated Topics</Text>
        </View>
        <EmptyStateCard
          iconName="analytics-outline"
          title="Ready to Analyze"
          description="Run local semantic analysis on your saved syllabus and PYQ papers."
          actionLabel="Analyze Topics"
          actionIconName="sparkles-outline"
          onActionPress={() => void runTopicAnalysis()}
        />
      </ScreenContainer>
    );
  }

  const openTopicDetail = (topic: TopicFrequency) => {
    router.push({
      pathname: '/topic-detail',
      params: { topicId: topic.topicId },
    });
  };

  return (
    <ScreenContainer>
      <View style={styles.headerBlock}>
        <Text style={styles.heading}>Top Repeated Topics</Text>
        <Text style={styles.subheading}>
          Every frequency score is directly traceable to extracted PYQ
          questions. Tap any topic to verify evidence or adjust mappings.
        </Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {analysisResult.totalSyllabusTopics}
          </Text>
          <Text style={styles.statLabel}>Syllabus Topics</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {analysisResult.totalAnalyzedQuestions}
          </Text>
          <Text style={styles.statLabel}>Analyzed Qs</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {analysisResult.repeatedTopicCount}
          </Text>
          <Text style={styles.statLabel}>Repeated (2+)</Text>
        </View>
        <Pressable
          onPress={() => router.push('/review-mappings')}
          style={[
            styles.statCard,
            analysisResult.reviewRequiredCount > 0 && styles.statCardHighlight,
          ]}>
          <Text
            style={[
              styles.statValue,
              analysisResult.reviewRequiredCount > 0 &&
                styles.statValueHighlight,
            ]}>
            {analysisResult.reviewRequiredCount}
          </Text>
          <Text style={styles.statLabel}>Needs Review</Text>
        </Pressable>
      </View>

      {analysisResult.reviewRequiredCount > 0 ||
      analysisResult.duplicateGroups.length > 0 ? (
        <View style={styles.noticeCard}>
          <View style={styles.noticeHeader}>
            <Ionicons
              name="help-circle-outline"
              size={20}
              color={Palette.primaryPressed}
            />
            <Text style={styles.noticeTitle}>
              {analysisResult.reviewRequiredCount > 0
                ? `${analysisResult.reviewRequiredCount} question${analysisResult.reviewRequiredCount === 1 ? '' : 's'} flagged for manual review`
                : 'Duplicate questions detected'}
            </Text>
          </View>
          <Text style={styles.noticeText}>
            Uncertain or out-of-syllabus questions are not forced into unrelated
            topics. Review them to confirm or assign syllabus topics.
          </Text>
          <AppButton
            label="Review Uncertain Mappings"
            iconName="checkmark-circle-outline"
            variant="secondary"
            onPress={() => router.push('/review-mappings')}
          />
        </View>
      ) : null}

      <View style={styles.actionRow}>
        <View style={styles.actionHalf}>
          <AppButton
            label="Reanalyze"
            iconName="refresh-outline"
            variant="outline"
            onPress={() => void runTopicAnalysis()}
          />
        </View>
        <View style={styles.actionHalf}>
          <AppButton
            label="Review All Qs"
            iconName="list-outline"
            variant="secondary"
            onPress={() => router.push('/review-mappings')}
          />
        </View>
      </View>

      <AppButton
        label="Create My Revision Plan"
        iconName="calendar-outline"
        onPress={() => router.push('/plan-setup')}
      />

      <View style={styles.controlsCard}>
        <View style={styles.searchBox}>
          <Ionicons
            name="search-outline"
            size={18}
            color={Palette.secondaryText}
          />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search topics or modules..."
            placeholderTextColor={Palette.mutedText}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons
                name="close-circle"
                size={18}
                color={Palette.mutedText}
              />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.filterRow}>
          {(['All', 'High', 'Medium', 'Low'] as PriorityFilter[]).map(
            (chip) => {
              const active = filter === chip;
              return (
                <Pressable
                  key={chip}
                  onPress={() => setFilter(chip)}
                  style={[styles.filterChip, active && styles.filterChipActive]}>
                  <Text
                    style={[
                      styles.filterChipText,
                      active && styles.filterChipTextActive,
                    ]}>
                    {chip}
                  </Text>
                </Pressable>
              );
            }
          )}
        </View>

        <View style={styles.sortRow}>
          <Text style={styles.resultsCountText}>
            Showing {displayedTopics.length} of {filteredTopics.length} topic
            {filteredTopics.length === 1 ? '' : 's'}
          </Text>
          <Pressable
            onPress={() =>
              setSortMode((prev) =>
                prev === 'frequency_desc' ? 'module_order' : 'frequency_desc'
              )
            }
            style={styles.sortToggle}>
            <Ionicons
              name="swap-vertical-outline"
              size={14}
              color={Palette.primaryPressed}
            />
            <Text style={styles.sortToggleText}>
              {sortMode === 'frequency_desc'
                ? 'Sorted by Frequency'
                : 'Sorted by Module'}
            </Text>
          </Pressable>
        </View>
      </View>

      {displayedTopics.length === 0 ? (
        <EmptyStateCard
          iconName="search-outline"
          title="No Matching Topics"
          description="Try clearing your search query or switching the priority filter."
        />
      ) : (
        <View style={styles.topicsList}>
          {displayedTopics.map((topic, index) => {
            const barWidthPct = Math.round(
              (topic.frequency / maxFrequency) * 100
            );
            return (
              <Pressable
                key={topic.topicId}
                onPress={() => openTopicDetail(topic)}
                style={({ pressed }) => [
                  styles.topicCard,
                  pressed && styles.topicCardPressed,
                ]}>
                <View style={styles.topicTopRow}>
                  <View style={styles.topicTitleWrap}>
                    <Text style={styles.topicRank}>#{index + 1}</Text>
                    <Text style={styles.topicName}>{topic.topicName}</Text>
                  </View>
                  <PriorityBadge priority={topic.priority} />
                </View>

                <Text style={styles.moduleLabel} numberOfLines={1}>
                  {topic.moduleName}
                </Text>

                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${barWidthPct}%`,
                        backgroundColor:
                          topic.priority === 'High'
                            ? Palette.primary
                            : topic.priority === 'Medium'
                              ? '#FB923C'
                              : '#D1D5DB',
                      },
                    ]}
                  />
                </View>

                <View style={styles.topicFooter}>
                  <View style={styles.metaRow}>
                    <Text style={styles.frequencyText}>
                      {topic.frequency}{' '}
                      {topic.frequency === 1 ? 'question' : 'questions'}
                    </Text>
                    <Text style={styles.metaDot}>•</Text>
                    <Text style={styles.yearsText}>
                      {topic.yearsAppeared.length > 0
                        ? `Years: ${topic.yearsAppeared.join(', ')}`
                        : '0 appearances in uploaded PYQs'}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={Palette.secondaryText}
                  />
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      {filteredTopics.length > 10 &&
      searchQuery.trim().length === 0 &&
      filter === 'All' ? (
        <AppButton
          label={
            showAllTopics
              ? 'Show Top 10 Only'
              : `Show All ${filteredTopics.length} Topics`
          }
          variant="outline"
          onPress={() => setShowAllTopics((prev) => !prev)}
        />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centeredState: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  stateText: {
    fontSize: 14,
    color: Palette.secondaryText,
    fontWeight: '500',
  },
  headerBlock: {
    gap: Spacing.xs,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: Palette.charcoal,
  },
  subheading: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.secondaryText,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: Palette.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 2,
  },
  statCardHighlight: {
    backgroundColor: Palette.softOrange,
    borderColor: Palette.lightOrange,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.charcoal,
  },
  statValueHighlight: {
    color: Palette.primaryPressed,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.secondaryText,
  },
  noticeCard: {
    backgroundColor: Palette.softOrange,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    gap: Spacing.sm,
  },
  noticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  noticeTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  noticeText: {
    fontSize: 13,
    lineHeight: 18,
    color: Palette.secondaryText,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionHalf: {
    flex: 1,
  },
  controlsCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.sm + 2,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.inputBorder,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Palette.charcoal,
    paddingVertical: 2,
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  filterChip: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
  },
  filterChipActive: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.secondaryText,
  },
  filterChipTextActive: {
    color: Palette.card,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
  },
  resultsCountText: {
    fontSize: 12,
    color: Palette.secondaryText,
    fontWeight: '500',
  },
  sortToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: Palette.softOrange,
  },
  sortToggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.primaryPressed,
  },
  topicsList: {
    gap: Spacing.md,
  },
  topicCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.sm,
    shadowColor: Palette.charcoal,
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  topicCardPressed: {
    opacity: 0.9,
  },
  topicTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  topicTitleWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs + 2,
    flex: 1,
  },
  topicRank: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.primary,
    marginTop: 2,
  },
  topicName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: Palette.charcoal,
    lineHeight: 21,
  },
  priorityBadge: {
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  badgeHigh: {
    backgroundColor: Palette.primary,
  },
  badgeMedium: {
    backgroundColor: Palette.lightOrange,
  },
  badgeLow: {
    backgroundColor: '#E5E7EB',
  },
  priorityBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextHigh: {
    color: Palette.card,
  },
  badgeTextMedium: {
    color: '#9A3412',
  },
  badgeTextLow: {
    color: Palette.secondaryText,
  },
  moduleLabel: {
    fontSize: 12,
    color: Palette.secondaryText,
    fontWeight: '500',
  },
  barTrack: {
    height: 7,
    borderRadius: Radius.pill,
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  topicFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.xs + 2,
    flex: 1,
  },
  frequencyText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  metaDot: {
    fontSize: 12,
    color: Palette.mutedText,
  },
  yearsText: {
    fontSize: 12,
    color: Palette.secondaryText,
  },
});
