export function InstallHelp() {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-stone-900">{"Telefonga o'rnatish"}</h2>
      <p className="mt-1 text-sm text-stone-500">
        {"KartaHisob — o'rnatiladigan veb-ilova. Uni Chrome yoki Safari manzilidan ochib, bosh ekranga qo'shing. Bu bitta HTML fayl emas."}
      </p>

      <div className="mt-4 space-y-4 text-sm text-stone-700">
        <div>
          <h3 className="font-semibold text-stone-900">Android, Chrome</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>KartaHisob manzilini Chrome da oching.</li>
            <li>{"Yuqori o'ngdagi uch nuqta menyusini bosing."}</li>
            <li>
              {"Ilovani o'rnatish yoki Bosh ekranga qo'shish ni tanlang."}
            </li>
            <li>{"O'rnatish ni tasdiqlang. Belgi bosh ekranda paydo bo'ladi."}</li>
          </ol>
        </div>

        <div>
          <h3 className="font-semibold text-stone-900">iPhone, Safari</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>KartaHisob manzilini Safari da oching.</li>
            <li>Pastdagi Ulashish tugmasini bosing.</li>
            <li>{"Bosh ekranga qo'shish ni tanlang."}</li>
            <li>{"Qo'shish ni bosing. Ilova Safari oynasisiz ochiladi."}</li>
          </ol>
        </div>
      </div>
    </section>
  );
}
