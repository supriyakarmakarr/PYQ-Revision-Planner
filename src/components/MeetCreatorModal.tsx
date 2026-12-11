import React, { useEffect, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Palette, Radius, Spacing } from '@/constants/palette';

const INSTAGRAM_URL =
  'https://www.instagram.com/supriya_karmakarr?knvt=OWJpanV6ZWlsbDFn';
const GITHUB_URL = 'https://github.com/supriyakarmakarr';
const CREATOR_QR_IMAGE = require('@/assets/images/creator-qr.png');

interface MeetCreatorModalProps {
  visible: boolean;
  onClose: () => void;
}

export function MeetCreatorModal({ visible, onClose }: MeetCreatorModalProps) {
  const [step, setStep] = useState<'menu' | 'coffee'>('menu');

  useEffect(() => {
    if (!visible) {
      setStep('menu');
    }
  }, [visible]);

  const openExternalUrl = async (url: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    await Linking.openURL(url);
  };

  const handleClose = () => {
    setStep('menu');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}>
      <Pressable style={styles.backdrop} onPress={handleClose}>
        <Pressable
          style={styles.card}
          onPress={(e) => {
            e.stopPropagation();
          }}>
          <View style={styles.topBar}>
            {step === 'coffee' ? (
              <Pressable
                onPress={() => setStep('menu')}
                accessibilityRole="button"
                accessibilityLabel="Back"
                style={({ pressed, hovered }) => [
                  styles.iconCircleBtn,
                  (pressed || hovered) && styles.iconCircleBtnActive,
                ]}>
                <Ionicons
                  name="arrow-back"
                  size={18}
                  color={Palette.charcoal}
                />
              </Pressable>
            ) : (
              <View style={styles.creatorPill}>
                <Ionicons name="person" size={14} color={Palette.primary} />
                <Text style={styles.creatorPillText}>Creator</Text>
              </View>
            )}

            <Pressable
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Close popup"
              style={({ pressed, hovered }) => [
                styles.iconCircleBtn,
                (pressed || hovered) && styles.iconCircleBtnActive,
              ]}>
              <Ionicons name="close" size={20} color={Palette.charcoal} />
            </Pressable>
          </View>

          {step === 'menu' ? (
            <View style={styles.content}>
              <Text style={styles.heading}>Meet the Creator</Text>
              <Text style={styles.subtitle}>
                Designed &amp; developed by Supriya Karmakar. Let&apos;s connect!
              </Text>

              <View style={styles.optionsList}>
                <Pressable
                  onPress={() => void openExternalUrl(INSTAGRAM_URL)}
                  accessibilityRole="button"
                  accessibilityLabel="Instagram"
                  style={({ pressed, hovered }) => [
                    styles.optionCard,
                    hovered && styles.optionCardHover,
                    pressed && styles.optionCardPressed,
                  ]}>
                  <View style={styles.optionIconBox}>
                    <Ionicons
                      name="logo-instagram"
                      size={20}
                      color={Palette.primary}
                    />
                  </View>
                  <View style={styles.optionTextWrap}>
                    <Text style={styles.optionLabel}>Instagram</Text>
                    <Text style={styles.optionHint}>@supriya_karmakarr</Text>
                  </View>
                  <Ionicons
                    name="open-outline"
                    size={18}
                    color={Palette.secondaryText}
                  />
                </Pressable>

                <Pressable
                  onPress={() => void openExternalUrl(GITHUB_URL)}
                  accessibilityRole="button"
                  accessibilityLabel="GitHub"
                  style={({ pressed, hovered }) => [
                    styles.optionCard,
                    hovered && styles.optionCardHover,
                    pressed && styles.optionCardPressed,
                  ]}>
                  <View style={styles.optionIconBox}>
                    <Ionicons
                      name="logo-github"
                      size={20}
                      color={Palette.charcoal}
                    />
                  </View>
                  <View style={styles.optionTextWrap}>
                    <Text style={styles.optionLabel}>GitHub</Text>
                    <Text style={styles.optionHint}>github.com/supriyakarmakarr</Text>
                  </View>
                  <Ionicons
                    name="open-outline"
                    size={18}
                    color={Palette.secondaryText}
                  />
                </Pressable>

                <Pressable
                  onPress={() => setStep('coffee')}
                  accessibilityRole="button"
                  accessibilityLabel="Buy Me a Coffee"
                  style={({ pressed, hovered }) => [
                    styles.optionCard,
                    styles.coffeeOptionCard,
                    hovered && styles.optionCardHover,
                    pressed && styles.optionCardPressed,
                  ]}>
                  <View style={styles.optionIconBox}>
                    <Ionicons
                      name="cafe"
                      size={20}
                      color={Palette.primaryPressed}
                    />
                  </View>
                  <View style={styles.optionTextWrap}>
                    <Text style={styles.optionLabel}>Buy Me a Coffee</Text>
                    <Text style={styles.optionHint}>
                      Support via GPay / PhonePe UPI QR
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={Palette.primary}
                  />
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.coffeeContent}>
              <View style={styles.coffeeBadge}>
                <Ionicons name="cafe" size={18} color={Palette.primary} />
                <Text style={styles.coffeeBadgeText}>UPI Support</Text>
              </View>

              <Text style={styles.heading}>Buy Me a Coffee</Text>
              <Text style={styles.coffeeSubtitle}>
                If you find this project helpful, you can support its creator.
              </Text>

              <View style={styles.qrFrame}>
                <Image
                  source={CREATOR_QR_IMAGE}
                  style={styles.qrImage}
                  resizeMode="contain"
                  accessibilityLabel="GPay and PhonePe UPI QR Code for Supriya Karmakar"
                />
              </View>

              <View style={styles.coffeeFooter}>
                <Pressable
                  onPress={() => setStep('menu')}
                  accessibilityRole="button"
                  style={({ pressed, hovered }) => [
                    styles.backBtn,
                    (pressed || hovered) && styles.backBtnActive,
                  ]}>
                  <Ionicons
                    name="arrow-back"
                    size={16}
                    color={Palette.charcoal}
                  />
                  <Text style={styles.backBtnText}>Back</Text>
                </Pressable>

                <Pressable
                  onPress={handleClose}
                  accessibilityRole="button"
                  style={({ pressed, hovered }) => [
                    styles.closeBtn,
                    (pressed || hovered) && styles.closeBtnActive,
                  ]}>
                  <Text style={styles.closeBtnText}>Close</Text>
                </Pressable>
              </View>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 28, 30, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    shadowColor: Palette.charcoal,
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
    gap: Spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  creatorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.softOrange,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 1,
    borderRadius: Radius.pill,
  },
  creatorPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.primaryPressed,
  },
  iconCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.pill,
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleBtnActive: {
    backgroundColor: Palette.softOrange,
    borderColor: Palette.lightOrange,
  },
  content: {
    gap: Spacing.sm,
  },
  heading: {
    fontSize: 20,
    fontWeight: '800',
    color: Palette.charcoal,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.secondaryText,
    marginBottom: Spacing.xs,
  },
  optionsList: {
    gap: Spacing.sm + 2,
    marginTop: Spacing.xs,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  coffeeOptionCard: {
    backgroundColor: Palette.softOrange,
    borderColor: Palette.lightOrange,
  },
  optionCardHover: {
    borderColor: Palette.primary,
    backgroundColor: Palette.softOrange,
  },
  optionCardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  optionIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Palette.card,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextWrap: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  optionHint: {
    fontSize: 12,
    color: Palette.secondaryText,
  },
  coffeeContent: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  coffeeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.softOrange,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 1,
    borderRadius: Radius.pill,
  },
  coffeeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.primaryPressed,
  },
  coffeeSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.secondaryText,
    textAlign: 'center',
    paddingHorizontal: Spacing.sm,
  },
  qrFrame: {
    backgroundColor: Palette.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    marginVertical: Spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrImage: {
    width: 220,
    height: 220,
  },
  coffeeFooter: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignSelf: 'stretch',
    marginTop: Spacing.xs,
  },
  backBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  backBtnActive: {
    backgroundColor: Palette.softOrange,
    borderColor: Palette.lightOrange,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  closeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Palette.primary,
  },
  closeBtnActive: {
    backgroundColor: Palette.primaryPressed,
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.card,
  },
});
