// The head script sets the initial palette before the static page paints.
export function useAppearance() {
  const dark = useState("dark", () => false);
  const label = computed(() => (dark.value ? "Switch to light mode" : "Switch to dark mode"));

  let media: MediaQueryList;
  let manual = false;

  function apply(night: boolean) {
    dark.value = night;
    const root = document.documentElement;

    root.dataset.theme = night ? "dark" : "light";

    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", getComputedStyle(root).getPropertyValue("--panel").trim());
  }

  function followSystem() {
    if (!manual) apply(media.matches);
  }

  function toggle() {
    manual = true;
    apply(!dark.value);

    try {
      localStorage.setItem("cwruded-appearance", dark.value ? "dark" : "light");
    } catch {
      /* Keep the selected palette for this visit. */
    }
  }

  onMounted(() => {
    media = window.matchMedia("(prefers-color-scheme: dark)");

    try {
      const value = localStorage.getItem("cwruded-appearance");
      manual = value === "dark" || value === "light";
      apply(manual ? value === "dark" : media.matches);
    } catch {
      apply(media.matches);
    }

    media.addEventListener("change", followSystem);
  });

  onBeforeUnmount(() => media.removeEventListener("change", followSystem));

  return { dark, label, toggle };
}
