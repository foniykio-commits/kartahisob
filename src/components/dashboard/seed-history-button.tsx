"use client";

import { seedFourteenMonths } from "@/app/actions/analytics";

export function SeedHistoryButton() {
  return (
    <form
      action={seedFourteenMonths}
      onSubmit={(event) => {
        const confirmed = window.confirm(
          "Barcha kartalar, amallar va byudjetlar 14 oylik namuna ma'lumot bilan almashtirilsinmi?",
        );
        if (!confirmed) {
          event.preventDefault();
        }
      }}
    >
      <button
        type="submit"
        className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50"
      >
        14 oylik namuna
      </button>
    </form>
  );
}
