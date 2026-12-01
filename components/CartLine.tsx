import React from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { C, R, S } from '@/constants/theme';
import { Stepper, Text, VegDot, tap } from '@/components/ui';
import { CartItem } from '@/types/cart';
import { formatSpiceLevel } from '@/utils/formatters';
import { getOptionSpice, getSectionSpice } from '@/lib/comboSpice';
import { stockLeftFor } from '@/lib/localStorageCart';

/** What the customer picked on a combo, one line per section ("Veg Curry of the Day: Kale Chane"). */
export function comboLines(item: CartItem): string[] {
  const sections = item.foodItem.sections ?? [];
  const chosen = item.comboSelections ?? {};
  const lines: string[] = [];
  for (const s of sections) {
    const ids = chosen[s._id] ?? [];
    const names = s.selectedItems.filter((si) => ids.includes(si._id)).map((si) => {
      const level = getOptionSpice(chosen, s._id, si._id);
      return level ? `${si.item.name}  ·  ${formatSpiceLevel(level)}` : si.item.name;
    });
    const own = getSectionSpice(chosen, s._id);
    if (names.length) lines.push(`${s.title}: ${names.join(', ')}${own ? `  ·  ${formatSpiceLevel(own)}` : ''}`);
  }
  return lines;
}

export default function CartLine({ item, onMinus, onPlus, onRemove, onEdit }: { item: CartItem; onMinus: () => void; onPlus: () => void; onRemove: () => void; onEdit?: () => void }) {
  const f = item.foodItem;
  // something to change besides the quantity (same rule as the website's cart)
  // small phones (iPhone SE, 375 wide): just the pencil, so quantity, Edit and price stay on one row
  const narrow = useWindowDimensions().width < 390;
  const canEdit = Boolean(onEdit && (f.hasCombo || (f.portions && f.portions.length > 1) || f.hasSpiceLevel || f.isEcoFriendlyContainer || f.allowInstructions));
  const tags = [
    item.selectedPortion ? item.selectedPortion : null,
    item.selectedSpiceLevel ? formatSpiceLevel(String(item.selectedSpiceLevel)) : null,
    item.isEcoFriendlyContainer ? 'Eco container' : null,
  ].filter(Boolean) as string[];
  const combo = comboLines(item);
  // an item with an order limit: no more than what is left
  const left = stockLeftFor(item.foodItem, item.selectedPortion);
  return (
    <View style={{ flexDirection: 'row', gap: S.md, paddingVertical: S.md }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, overflow: 'hidden', backgroundColor: C.surface }}>
        <Image source={item.foodItem.url ? { uri: item.foodItem.url } : undefined} style={{ width: '100%', height: '100%' }} contentFit="cover" />
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
          <View style={{ paddingTop: 3 }}><VegDot veg={item.foodItem.veg} size={14} /></View>
          <Text weight="semibold" size={15} style={{ flex: 1 }} numberOfLines={2}>{item.foodItem.name}</Text>
          <Pressable
            hitSlop={12}
            onPress={() => {
              tap();
              onRemove();
            }}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${item.foodItem.name}`}
          >
            <Ionicons name="trash-outline" size={20} color={C.faint} />
          </Pressable>
        </View>
        {tags.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
            {tags.map((t) => (
              <View key={t} style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: R.sm, backgroundColor: t === 'Eco container' ? C.greenBg : C.surface }}>
                <Text size={12} weight="medium" color={t === 'Eco container' ? C.green : C.body}>{t}</Text>
              </View>
            ))}
          </View>
        )}
        {combo.map((l) => (
          <Text key={l} size={12} color={C.muted} style={{ marginTop: 2 }}>{l}</Text>
        ))}
        {!!item.notes && <Text size={12} color={C.muted} style={{ marginTop: 2, fontStyle: 'italic' }}>Instructions: {item.notes}</Text>}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: S.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
            <Stepper compact value={item.quantity} onMinus={onMinus} onPlus={onPlus} plusDisabled={left !== null && left <= 0} />
            {canEdit && (
              <Pressable
                onPress={() => { tap(); onEdit?.(); }}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${f.name}`}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, height: 34, minWidth: 34, paddingHorizontal: narrow ? 0 : 12, borderRadius: R.pill, borderWidth: 1, borderColor: '#E4D6BC', backgroundColor: '#FFFEFB' }}
              >
                <Ionicons name="pencil" size={14} color="#6B4A12" />
                {!narrow && <Text weight="semibold" size={14} color="#6B4A12">Edit</Text>}
              </Pressable>
            )}
          </View>
          <Text weight="bold" size={16}>${item.totalPrice.toFixed(2)}</Text>
        </View>
      </View>
    </View>
  );
}
