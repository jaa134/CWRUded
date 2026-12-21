type ScrollTarget = Readonly<Ref<HTMLElement | null>>;

export function useExploreDrawer(drawer: ScrollTarget, content: ScrollTarget) {
  const { selected, expanded, walk, settings } = useCampus();

  // The list scrolls on tall screens. In landscape the whole drawer can
  // scroll instead, so remember both offsets before Vue swaps the content.
  function capture() {
    const inner = content.value?.scrollTop ?? 0;
    const outer = drawer.value?.scrollTop ?? 0;

    return () => {
      content.value?.scrollTo(0, inner);
      drawer.value?.scrollTo(0, outer);
    };
  }

  let restoreList: (() => void) | undefined;
  let listWasOpen = false;

  watch([selected, expanded], async ([id], [previous, wasOpen]) => {
    if (id === previous) return;

    if (!previous) {
      listWasOpen = wasOpen;
      restoreList = capture();
    }

    if (!id) expanded.value = listWasOpen;
    await nextTick();

    if (id) {
      content.value?.scrollTo(0, 0);
      drawer.value?.scrollTo(0, 0);
    } else {
      restoreList?.();
      restoreList = undefined;
    }
  });

  // Closing a walk restores the directory or place it replaced, unless
  // the user chose a different destination from the route panel.
  let beforeWalk: { id?: string; restore: () => void } | undefined;

  watch(
    () => !!walk.value,
    async (walking) => {
      if (walking) {
        beforeWalk = { id: selected.value, restore: capture() };
        drawer.value?.scrollTo(0, 0);
        return;
      }

      const previous = beforeWalk;
      beforeWalk = undefined;
      if (!previous || selected.value !== previous.id) return;

      await nextTick();
      previous.restore();
    },
  );

  watch(settings, () => content.value?.scrollTo(0, 0), { deep: true });

  let startY = 0;

  function startSwipe(event: TouchEvent) {
    startY = event.touches[0]!.clientY;
  }

  function endSwipe(event: TouchEvent) {
    const distance = event.changedTouches[0]!.clientY - startY;
    if (Math.abs(distance) > 18) expanded.value = distance < 0;
  }

  return { startSwipe, endSwipe };
}
