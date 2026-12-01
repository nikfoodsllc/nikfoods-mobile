import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui';
import { C, S } from '@/constants/theme';
import { calculateDayTotal } from '@/lib/cartLogic';
import { ownDayFix, planDeliveries } from '@/lib/deliveryPlan';
import type { CartDay } from '@/types/cart';

export interface DayNote {
  /** "Tuesday" */
  dayName: string;
  dayTotal: number;
  minValue: number;
  /** where this day's items are delivered ("Thursday, Nov 19"); left out while the order cannot be placed yet */
  deliveredOn?: string;
  /** why it is delivered on a different day */
  reasonText?: string;
  /** for the day other days are delivered with: who rides along */
  includesText?: string;
  /** what it takes to deliver this day on its own day */
  fixText?: string;
  /** the card with the progress bar: the day is under the minimum, or delivered on a different day */
  showBar: boolean;
}

const tidy = (s: string) => s.replace(/,\s*\d{4}$/, '');
const money = (n: number) => `$${n.toFixed(2)}`;

/**
 * What the cart says about one day (word for word the website's cart, components/cart/CartDaySection.tsx): how it stands against the
 * minimum, where its items are really delivered, why a day moves, who is delivered with it, and the smallest addition that would
 * keep a moved day on its own day. `null` with fewer than two days in the cart or an empty day.
 */
export function dayNote(days: CartDay[], cartDay: CartDay, minValue: number): DayNote | null {
  if (days.length < 2 || cartDay.items.length === 0) return null;
  const totals = days.map((d) => ({ date: d.date, dayTotal: calculateDayTotal(d.items) }));
  const nameOf = (date: string) => (days.find((d) => d.date === date)?.formattedDate || date).split(',')[0];
  const labelOf = (date: string) => days.find((d) => d.date === date)?.formattedDate || date;
  const dayName = (cartDay.formattedDate || String(cartDay.day)).split(',')[0];
  const dayTotal = calculateDayTotal(cartDay.items);
  const plan = planDeliveries(totals, minValue); // null = the order cannot be placed yet
  const actual = plan?.get(cartDay.date);
  const moved = Boolean(actual && actual !== cartDay.date);
  let fixText: string | undefined;
  let reasonText: string | undefined;
  let includesText: string | undefined;
  if (plan && actual && moved) {
    // why this day travels with a later one: the day itself is under the minimum, or it meets it but the days after it add up to
    // less than the minimum and cannot be delivered on their own
    if (dayTotal < minValue) {
      reasonText = `${dayName} is under the $${minValue.toFixed(0)} minimum, so it is delivered together with ${nameOf(actual)}.`;
    } else {
      const later = totals.filter((d) => new Date(d.date).getTime() > new Date(cartDay.date).getTime());
      const laterTotal = later.reduce((a, d) => a + d.dayTotal, 0);
      const names = later.map((d) => nameOf(d.date));
      const who = names.length === 1 ? `${names[0]} (${money(laterTotal)})` : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} (${money(laterTotal)} together)`;
      reasonText = `${dayName} meets the $${minValue.toFixed(0)} minimum, but ${who} ${names.length === 1 ? 'is' : 'are'} under it and cannot be delivered on ${names.length === 1 ? 'its' : 'their'} own, so ${dayName}'s items are delivered with ${names.length === 1 ? 'it' : 'them'}.`;
    }
    const fix = ownDayFix(totals, minValue, cartDay.date);
    if (fix) fixText = `To deliver ${dayName}'s items on ${dayName}, add ${money(fix.amount)} more to ${fix.toDate === cartDay.date ? dayName : nameOf(fix.toDate)}.`;
  } else if (plan && actual === cartDay.date) {
    // the day other days are delivered with
    const riders = totals.filter((d) => d.date !== cartDay.date && plan.get(d.date) === cartDay.date).map((d) => `${nameOf(d.date)}'s`);
    if (riders.length) includesText = `Also delivered here: ${riders.length === 1 ? riders[0] : `${riders.slice(0, -1).join(', ')} and ${riders[riders.length - 1]}`} items.`;
  }
  return { dayName, dayTotal, minValue, deliveredOn: actual ? labelOf(actual) : undefined, reasonText, includesText, fixText, showBar: dayTotal < minValue || moved };
}

/** The website's day card: a white box with one gold progress bar for a day under the minimum or delivered on another day; otherwise one line. */
export default function DayMinimumCard({ note }: { note: DayNote }) {
  const { dayName, dayTotal, minValue, deliveredOn, reasonText, includesText, fixText, showBar } = note;
  const progress = Math.min(1, minValue > 0 ? dayTotal / minValue : 1);
  const lines = (
    <>
      {!!deliveredOn && <Text size={15} color={C.ink} style={{ marginTop: showBar ? S.sm : 0, lineHeight: 21 }}>Delivered {tidy(deliveredOn)}</Text>}
      {[reasonText, includesText, fixText].filter(Boolean).map((t) => (
        <Text key={t} size={14} color={C.muted} style={{ marginTop: 4, lineHeight: 20 }}>{t}</Text>
      ))}
    </>
  );
  if (!showBar) return deliveredOn ? <View style={{ marginTop: S.sm }}>{lines}</View> : null;
  return (
    <View accessibilityRole="summary" style={{ marginTop: S.sm, padding: 14, borderRadius: 16, backgroundColor: C.white, borderWidth: 1, borderColor: 'rgba(31, 23, 18, 0.1)' }}>
      <Text weight="bold" size={15} color={C.ink} style={{ fontVariant: ['tabular-nums'] }}>{`${dayName}: ${money(dayTotal)} of $${minValue.toFixed(0)} minimum`}</Text>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={`Progress to the ${dayName} minimum`}
        accessibilityValue={{ min: 0, max: minValue, now: Math.min(dayTotal, minValue) }}
        style={{ marginTop: S.sm, height: 6, borderRadius: 3, backgroundColor: '#ECE8E1', overflow: 'hidden' }}
      >
        <View style={{ height: '100%', width: `${progress * 100}%`, borderRadius: 3, backgroundColor: '#B8893B' }} />
      </View>
      {lines}
    </View>
  );
}
