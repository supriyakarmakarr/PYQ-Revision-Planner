import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Palette, Radius, Spacing } from '@/constants/palette';
import { formatLocalDate, parseLocalDate } from '@/services/planGenerator';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface DateCalendarPickerProps {
  mode: 'single' | 'multi';
  selectedDate?: string;
  selectedDates?: string[];
  minDate: string; // YYYY-MM-DD inclusive
  maxDate?: string; // YYYY-MM-DD inclusive
  onSelectSingle?: (date: string) => void;
  onToggleMulti?: (date: string) => void;
}

export function DateCalendarPicker({
  mode,
  selectedDate,
  selectedDates = [],
  minDate,
  maxDate,
  onSelectSingle,
  onToggleMulti,
}: DateCalendarPickerProps) {
  const initialRef = useMemo(() => {
    const base = selectedDate ? parseLocalDate(selectedDate) : parseLocalDate(minDate);
    return { year: base.getFullYear(), month: base.getMonth() };
  }, [selectedDate, minDate]);

  const [viewYear, setViewYear] = useState(initialRef.year);
  const [viewMonth, setViewMonth] = useState(initialRef.month);

  const multiSet = useMemo(() => new Set(selectedDates), [selectedDates]);

  const monthLabel = useMemo(() => {
    const dt = new Date(viewYear, viewMonth, 1);
    return dt.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }, [viewYear, viewMonth]);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const items: (null | { day: number; dateStr: string })[] = [];

    for (let i = 0; i < firstDay; i += 1) {
      items.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateStr = formatLocalDate(new Date(viewYear, viewMonth, day));
      items.push({ day, dateStr });
    }
    while (items.length % 7 !== 0) {
      items.push(null);
    }
    return items;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.monthBar}>
        <Pressable
          onPress={goPrevMonth}
          accessibilityLabel="Previous month"
          style={styles.navBtn}>
          <Ionicons name="chevron-back" size={18} color={Palette.charcoal} />
        </Pressable>
        <Text style={styles.monthTitle}>{monthLabel}</Text>
        <Pressable
          onPress={goNextMonth}
          accessibilityLabel="Next month"
          style={styles.navBtn}>
          <Ionicons name="chevron-forward" size={18} color={Palette.charcoal} />
        </Pressable>
      </View>

      <View style={styles.weekdaysRow}>
        {WEEKDAYS.map((day) => (
          <Text key={day} style={styles.weekdayLabel}>
            {day}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((cell, idx) => {
          if (!cell) {
            return <View key={`empty_${idx}`} style={styles.cell} />;
          }

          const isDisabled =
            cell.dateStr < minDate ||
            (maxDate !== undefined && cell.dateStr > maxDate);

          const isSelected =
            mode === 'single'
              ? cell.dateStr === selectedDate
              : multiSet.has(cell.dateStr);

          return (
            <Pressable
              key={cell.dateStr}
              disabled={isDisabled}
              onPress={() => {
                if (mode === 'single') {
                  onSelectSingle?.(cell.dateStr);
                } else {
                  onToggleMulti?.(cell.dateStr);
                }
              }}
              style={[
                styles.cell,
                isSelected &&
                  (mode === 'single' ? styles.selectedSingle : styles.selectedMulti),
                isDisabled && styles.cellDisabled,
              ]}>
              <Text
                style={[
                  styles.cellText,
                  isSelected &&
                    (mode === 'single'
                      ? styles.selectedSingleText
                      : styles.selectedMultiText),
                  isDisabled && styles.cellDisabledText,
                ]}>
                {cell.day}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Palette.background,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.sm,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    backgroundColor: Palette.card,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  weekdaysRow: {
    flexDirection: 'row',
  },
  weekdayLabel: {
    width: '14.2857%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: Palette.secondaryText,
    paddingVertical: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
  },
  cellText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.charcoal,
  },
  cellDisabled: {
    opacity: 0.35,
  },
  cellDisabledText: {
    color: Palette.mutedText,
  },
  selectedSingle: {
    backgroundColor: Palette.primary,
  },
  selectedSingleText: {
    color: Palette.card,
    fontWeight: '800',
  },
  selectedMulti: {
    backgroundColor: Palette.errorBackground,
    borderWidth: 1,
    borderColor: Palette.error,
  },
  selectedMultiText: {
    color: Palette.error,
    fontWeight: '800',
  },
});
