import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ItemSheet from '@/components/ItemSheet';
import Reveal from '@/components/Reveal';
import { Button, Money, tap, Text, VegDot } from '@/components/ui';
import { C, CONTENT_MAX, FONT, R, S, shadow } from '@/constants/theme';
import { useCart } from '@/contexts/CartContext';
import * as localCart from '@/lib/localStorageCart';
import { ecoPreselected, getEcoPreselect } from '@/lib/menuPrefs';
import { shortDay, upsellPicks, type UpsellMenu, type UpsellPick } from '@/lib/upsell';
import type { DayType } from '@/types/cart';
import type { FoodItem } from '@/types/food';
import type { CartCustomizations } from '@/types/localCart';

// shown once per app session; checkout clears it after a paid order so the next order offers it again
let seenThisSession = false;
export function resetUpsellSeen() {
  seenThisSession = false;
}

/**
 * "Room for one more?": dishes the admin marked Upsell that go with the order and are not in the cart yet (same rules as the website,
 * lib/upsell.ts). Shown once when checkout opens; simple dishes are added in place, dishes with choices open their item sheet.
 */
export default function UpsellSheet({ ready }: { ready: boolean }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { cart, refreshCart } = useCart();
  const [picks, setPicks] = useState<UpsellPick[]>([]);
  const [open, setOpen] = useState(false);
  const [optionsFor, setOptionsFor] = useState<UpsellPick | null>(null);
  /** the day picked on a card that can go on several cart days (item id -> date); missing = its earliest day */
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const checked = useRef(false);

  useEffect(() => {
    if (!ready || checked.current || seenThisSession || !cart || cart.days.length === 0) return;
    checked.current = true;
    const cartDays = cart.days.map((d) => ({ date: d.date, day: String(d.day), foodItemIds: d.items.map((i) => i.foodItem?._id).filter(Boolean) as string[] }));
    void (async () => {
      try {
        const r = await fetch('/api/home-menu');
        const j = await r.json();
        const found = upsellPicks((j.data ?? j) as UpsellMenu, cartDays);
        if (found.length === 0) return;
        seenThisSession = true;
        setPicks(found);
        setOpen(true);
      } catch {
        // no menu: straight to checkout
      }
    })();
  }, [ready, cart]);

  const several = useMemo(() => new Set(picks.map((p) => p.date)).size > 1 || (cart?.days.length ?? 0) > 1, [picks, cart]);
  /** the suggestion on the day the customer picked (or its earliest day) */
  const at = (p: UpsellPick): UpsellPick => {
    const day = p.days.find((d) => d.date === chosen[p.item._id]);
    return day ? { ...p, date: day.date, day: day.day } : p;
  };
  const qtyOf = (p: UpsellPick) => localCart.getDayQuantity(p.day as DayType, p.item._id);
  /** added on any of its days */
  const anyAdded = (p: UpsellPick) => p.days.some((d) => localCart.getDayQuantity(d.day as DayType, p.item._id) > 0);
  const [, bump] = useState(0);
  const after = async () => {
    bump((n) => n + 1);
    await refreshCart();
  };
  const addedCount = picks.filter(anyAdded).length;

  const addOne = (p: UpsellPick) => {
    localCart.addItem(p.day as DayType, p.date, p.item as unknown as FoodItem, 1, { ...ecoPreselected(p.item as unknown as FoodItem, getEcoPreselect()), addedFrom: 'upsell' });
    void after();
  };
  const change = (p: UpsellPick, delta: number) => {
    const line = localCart.getFirstLineForFoodOnDay(p.day as DayType, p.item._id);
    if (!line) return delta > 0 ? addOne(p) : undefined;
    const next = line.quantity + delta;
    if (next <= 0) localCart.removeItem(p.day as DayType, line.lineId);
    else localCart.updateQuantity(p.day as DayType, line.lineId, next);
    void after();
  };
  const onSheetAdd = (item: FoodItem, customizations: CartCustomizations, quantity: number) => {
    const p = optionsFor;
    setOptionsFor(null);
    if (!p) return;
    localCart.addItem(p.day as DayType, p.date, item, quantity, { ...customizations, addedFrom: 'upsell' });
    void after();
  };

  if (picks.length === 0) return null;

  const contentWidth = Math.min(width, CONTENT_MAX);
  const gap = S.md;
  const cardWidth = (contentWidth - S.lg * 2 - gap) / 2;

  return (
    <Modal visible={open} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setOpen(false)}>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}>
        <View style={{ width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', flex: 1 }}>
          <View style={{ paddingHorizontal: S.lg, paddingTop: S.lg, paddingBottom: S.md }}>
            <Pressable
              onPress={() => setOpen(false)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close and continue to checkout"
              style={{ position: 'absolute', right: S.lg, top: S.lg, width: 40, height: 40, borderRadius: 20, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', zIndex: 2 }}
            >
              <Ionicons name="close" size={20} color={C.text} />
            </Pressable>
            <Text style={{ fontFamily: FONT.display, fontSize: 36, lineHeight: 40, color: C.ink, paddingRight: 48 }} accessibilityRole="header">
              Room for one more?
            </Text>
            <Text size={15} color={C.body} style={{ marginTop: 6 }}>Favourites that go with your order.</Text>
          </View>

          <ScrollView contentContainerStyle={{ paddingHorizontal: S.lg, paddingBottom: S.xl, flexDirection: 'row', flexWrap: 'wrap', gap }}>
            {picks.map((pick, index) => {
              const p = at(pick);
              const qty = qtyOf(p);
              const added = anyAdded(p);
              const choice = p.days.length > 1;
              const url = typeof p.item.url === 'string' ? p.item.url : '';
              return (
                <Reveal key={p.item._id} index={index}>
                  <View
                    style={[
                      { width: cardWidth, backgroundColor: C.white, borderRadius: R.lg, padding: 8, borderWidth: 2, borderColor: added ? C.gold : 'transparent' },
                      added ? null : shadow,
                    ]}
                  >
                    <View style={{ aspectRatio: 1, borderRadius: R.md, overflow: 'hidden', backgroundColor: C.surface }}>
                      <Image source={url ? { uri: url } : undefined} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} accessibilityLabel={p.item.name} />
                      <View style={{ position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 6, padding: 3 }}>
                        <VegDot veg={p.item.veg !== false} size={14} />
                      </View>
                      {added && (
                        <View style={{ position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name="checkmark" size={16} color={C.white} />
                        </View>
                      )}
                    </View>
                    <View style={{ paddingHorizontal: 4, paddingTop: 10, paddingBottom: 2, flex: 1 }}>
                      <Text weight="semibold" size={14} numberOfLines={2} style={{ minHeight: 36, lineHeight: 18 }}>{p.item.name}</Text>
                      <Text size={13} color={C.body} style={{ marginTop: 4 }}>
                        {p.needsOptions && (p.item.portions?.length ?? 0) > 1 ? 'from ' : ''}
                        <Money value={p.fromPrice} size={13} color={C.body} />
                        {several && !choice ? ` · ${shortDay(p.day)}` : ''}
                      </Text>
                      {/* it can go on several of the cart's days: the customer picks one (the earliest to start with) */}
                      {choice && (
                        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
                          {p.days.map((d) => {
                            const on = d.date === p.date;
                            return (
                              <Pressable
                                key={d.date}
                                accessibilityRole="radio"
                                accessibilityState={{ checked: on }}
                                accessibilityLabel={`Deliver on ${d.day}`}
                                hitSlop={4}
                                onPress={() => {
                                  tap();
                                  setChosen((c) => ({ ...c, [p.item._id]: d.date }));
                                }}
                                style={{ paddingHorizontal: 10, height: 28, borderRadius: R.pill, justifyContent: 'center', borderWidth: 1, borderColor: on ? C.ink : 'rgba(26,20,16,0.18)', backgroundColor: on ? C.ink : C.white }}
                              >
                                <Text weight="semibold" size={12.5} color={on ? C.ivory : C.text}>{shortDay(d.day)}</Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      )}
                      <View style={{ marginTop: 10 }}>
                        {p.needsOptions ? (
                          <Button small variant={added ? 'primary' : 'outline'} label={added ? 'Add another' : 'Choose'} onPress={() => setOptionsFor(p)} />
                        ) : added ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.ink, borderRadius: R.pill, height: 42, paddingHorizontal: 4 }}>
                            <Pressable hitSlop={6} accessibilityRole="button" accessibilityLabel={`One less ${p.item.name}`} onPress={() => { tap(); change(p, -1); }} style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
                              <Ionicons name="remove" size={18} color={C.ivory} />
                            </Pressable>
                            <Text weight="bold" size={15} color={C.ivory} accessibilityLiveRegion="polite">{qty}</Text>
                            <Pressable hitSlop={6} accessibilityRole="button" accessibilityLabel={`One more ${p.item.name}`} onPress={() => { tap(); change(p, 1); }} style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
                              <Ionicons name="add" size={18} color={C.ivory} />
                            </Pressable>
                          </View>
                        ) : (
                          <Button
                            small
                            variant="outline"
                            icon="add"
                            label="Add"
                            onPress={() => {
                              tap();
                              addOne(p);
                            }}
                          />
                        )}
                      </View>
                    </View>
                  </View>
                </Reveal>
              );
            })}
          </ScrollView>

          <View style={{ paddingHorizontal: S.lg, paddingTop: S.md, paddingBottom: Math.max(insets.bottom, S.lg), borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg }}>
            <Button arrow label={addedCount > 0 ? 'Continue to checkout' : 'No thanks, check out'} onPress={() => setOpen(false)} />
          </View>
        </View>

        {/* dishes with choices: the usual item sheet, adding to the day this suggestion is for */}
        <ItemSheet item={(optionsFor?.item as unknown as FoodItem) ?? null} onClose={() => setOptionsFor(null)} onAdd={onSheetAdd} withQuantity />
      </View>
    </Modal>
  );
}
