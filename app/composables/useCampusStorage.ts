import { parseCampusData, storageKey } from "../lib/storage";

// Mount once at the app root. Each later change retries a failed write.
export function useCampusStorage() {
  const { saved, plan, localOnly } = useCampus();

  onMounted(() => {
    try {
      const restored = parseCampusData(localStorage.getItem(storageKey));
      saved.value = restored.saved;
      plan.value = restored.plan;
    } catch {
      localOnly.value = true;
    }

    watch([saved, plan], () => {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ saved: saved.value, plan: plan.value }));
        localOnly.value = false;
      } catch {
        localOnly.value = true;
      }
    });
  });
}
