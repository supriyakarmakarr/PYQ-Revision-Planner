import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AppButton } from '@/components/AppButton';
import { MeetCreatorModal } from '@/components/MeetCreatorModal';
import { ScreenContainer } from '@/components/ScreenContainer';
import { Palette, Radius, Spacing } from '@/constants/palette';
import { usePlanner } from '@/hooks/usePlanner';

const HIGHLIGHTS = [
  {
    icon: 'document-text-outline' as const,
    title: 'Organize Syllabus & PYQs',
    subtitle: 'Store your course modules alongside past question papers in one place.',
  },
  {
    icon: 'analytics-outline' as const,
    title: 'Spot Repeated Topics',
    subtitle: 'Trace topic frequency directly back to actual exam questions.',
  },
  {
    icon: 'calendar-outline' as const,
    title: 'Plan Smart Revision',
    subtitle: 'Turn exam priorities into a clear, day-by-day study schedule.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { completeOnboarding } = usePlanner();
  const [submitting, setSubmitting] = useState(false);
  const [creatorModalVisible, setCreatorModalVisible] = useState(false);

  const handleGetStarted = async () => {
    setSubmitting(true);
    try {
      await completeOnboarding();
      router.replace('/(tabs)');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer
      edges={['top', 'bottom', 'left', 'right']}
      contentStyle={styles.scrollContent}>
      <View style={styles.heroIllustration}>
        <View style={styles.outerRing}>
          <View style={styles.innerCircle}>
            <Ionicons name="school" size={44} color={Palette.primary} />
          </View>
        </View>

        <View style={styles.floatingCardLeft}>
          <Ionicons name="layers-outline" size={16} color={Palette.primary} />
          <Text style={styles.floatingCardText}>Syllabus</Text>
        </View>

        <View style={styles.floatingCardRight}>
          <Ionicons
            name="newspaper-outline"
            size={16}
            color={Palette.charcoal}
          />
          <Text style={styles.floatingCardText}>PYQs</Text>
        </View>
      </View>

      <View style={styles.headerBlock}>
        <View style={styles.appBadge}>
          <Text style={styles.appBadgeText}>EXAM PREP COMPANION</Text>
        </View>
        <Text style={styles.title}>PYQ Revision Planner</Text>
        <Text style={styles.description}>
          Prepare smarter by pairing your official syllabus with previous
          years&apos; question papers to focus on what actually matters.
        </Text>
      </View>

      <View style={styles.highlightsCard}>
        {HIGHLIGHTS.map((item) => (
          <View
            key={item.title}
            style={[styles.highlightRow, styles.highlightDivider]}>
            <View style={styles.highlightIconBox}>
              <Ionicons name={item.icon} size={20} color={Palette.primary} />
            </View>
            <View style={styles.highlightTextBox}>
              <Text style={styles.highlightTitle}>{item.title}</Text>
              <Text style={styles.highlightSubtitle}>{item.subtitle}</Text>
            </View>
          </View>
        ))}

        <Pressable
          onPress={() => setCreatorModalVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Meet the Creator"
          style={({ pressed, hovered }) => [
            styles.highlightRow,
            styles.creatorRow,
            hovered && styles.creatorRowHover,
            pressed && styles.creatorRowPressed,
          ]}>
          <View style={styles.highlightIconBox}>
            <Ionicons name="person-outline" size={20} color={Palette.primary} />
          </View>
          <View style={styles.highlightTextBox}>
            <Text style={styles.highlightTitle}>Meet the Creator</Text>
            <Text style={styles.highlightSubtitle}>
              Designed &amp; developed by Supriya Karmakar. Let&apos;s connect!
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={Palette.secondaryText}
            style={styles.creatorArrow}
          />
        </Pressable>
      </View>

      <MeetCreatorModal
        visible={creatorModalVisible}
        onClose={() => setCreatorModalVisible(false)}
      />

      <View style={styles.footer}>
        <AppButton
          label="Get Started"
          iconName="arrow-forward"
          loading={submitting}
          onPress={handleGetStarted}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
  heroIllustration: {
    height: 170,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  outerRing: {
    width: 132,
    height: 132,
    borderRadius: Radius.pill,
    backgroundColor: Palette.softOrange,
    borderWidth: 2,
    borderColor: Palette.lightOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerCircle: {
    width: 92,
    height: 92,
    borderRadius: Radius.pill,
    backgroundColor: Palette.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Palette.primary,
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  floatingCardLeft: {
    position: 'absolute',
    left: 20,
    bottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    backgroundColor: Palette.card,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.border,
    shadowColor: Palette.charcoal,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  floatingCardRight: {
    position: 'absolute',
    right: 22,
    top: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    backgroundColor: Palette.card,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.border,
    shadowColor: Palette.charcoal,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  floatingCardText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  headerBlock: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  appBadge: {
    backgroundColor: Palette.softOrange,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  appBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Palette.primaryPressed,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Palette.charcoal,
    textAlign: 'center',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: Palette.secondaryText,
    textAlign: 'center',
    paddingHorizontal: Spacing.sm,
  },
  highlightsCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    shadowColor: Palette.charcoal,
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  highlightDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  highlightIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Palette.softOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightTextBox: {
    flex: 1,
    gap: 2,
  },
  highlightTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  highlightSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.secondaryText,
  },
  creatorRow: {
    alignItems: 'center',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.xs,
    marginHorizontal: -Spacing.xs,
  },
  creatorRowHover: {
    backgroundColor: Palette.background,
  },
  creatorRowPressed: {
    backgroundColor: Palette.softOrange,
    opacity: 0.9,
  },
  creatorArrow: {
    marginLeft: Spacing.xs,
  },
  footer: {
    paddingTop: Spacing.sm,
  },
});
