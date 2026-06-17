import React from "react";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col w-full min-h-screen bg-white text-black">
      {/* 1. HERO TILE (Pure White - DESIGN.md Layout with Strict White Theme) */}
      <section className="w-full bg-white text-black flex flex-col justify-center items-center text-center px-6 py-24 md:py-32 border-b border-neutral-200">
        <div className="max-w-3xl flex flex-col items-center">
          <span className="text-xs font-semibold tracking-[0.15em] uppercase text-black mb-3">
            Osobní Profil
          </span>
          <h1 className="apple-hero-display font-semibold text-black mb-4">
            Kdo je Cekki?
          </h1>
          <p className="apple-lead text-black mb-8 max-w-xl">
            Tadeáš Grigori — student, začínající programátor v jazyce C#, rybář a nadšený sportovec.
          </p>
          <div className="flex flex-row space-x-4">
            <Link
              href="/auth/login"
              className="bg-primary hover:bg-primary-focus text-white rounded-apple-pill py-[11px] px-[22px] text-[15px] font-normal transition-all active:scale-[0.95]"
            >
              Správa účtu
            </Link>
            <a
              href="#o-mne"
              className="text-primary hover:underline text-[15px] font-normal flex items-center"
            >
              Více o mně <span className="ml-1">↓</span>
            </a>
          </div>
        </div>
      </section>

      {/* 2. ABOUT TILE (Pure White Background) */}
      <section id="o-mne" className="w-full bg-white text-black px-6 py-20 md:py-28 border-b border-neutral-200">
        <div className="max-w-3xl mx-auto flex flex-col">
          <span className="text-xs font-semibold tracking-[0.15em] uppercase text-black mb-4">
            O mně
          </span>
          <h2 className="apple-display-lg font-semibold text-black mb-6">
            Tadeáš Grigori
          </h2>
          <p className="text-[17px] leading-[1.47] tracking-[-0.022em] text-black font-normal">
            Jsem Tadeáš Grigori, student, který se vášnivě zajímá o rybaření, basketbal, programování v jazyce C# a počítačové hry. Mým hlavním koníčkem je rybaření, kde nacházím klid a harmonii s přírodou. Kromě toho se také intenzivně věnuji basketbalu, který mi dodává energii a radost ze hry. V oblasti programování mě nejvíce zaujal jazyk C#, kterým se snažím zdokonalovat a vytvářet nové projekty. Ve volném čase se často ponořuji do sveta počítačových her, které mi poskytují nejen zábavu, ale také možnost objevovat nové virtuální světy a rozvíjet svou kreativitu. Rád se seznamuji s novými lidmi a naslouchám jejich příběhům, stejně jako se dělím o své vlastní zážitky a zkušenosti.
          </p>
        </div>
      </section>

      {/* 3. EDUCATION & DETAILS TILE (Pure White Background) */}
      <section className="w-full bg-white text-black px-6 py-20 md:py-28 border-b border-neutral-200">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16">
          {/* Vzdělání */}
          <div className="flex flex-col">
            <span className="text-xs font-semibold tracking-[0.15em] uppercase text-black mb-4">
              Vzdělání
            </span>
            <h3 className="apple-display-md font-semibold text-black mb-6">
              Škola
            </h3>
            
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 flex flex-col space-y-4">
              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-black mb-1">
                  Škola (Instituce)
                </span>
                <span className="text-[17px] font-semibold text-black">
                  ZŠ Chlumec nad Cidlinou
                </span>
              </div>

              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-black mb-1">
                  Období
                </span>
                <span className="text-[17px] font-normal text-black">
                  1.9. 2018 - 30.6. 2027
                </span>
              </div>

              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-black mb-1">
                  Popis
                </span>
                <span className="text-[15px] leading-[1.4] text-black">
                  Studoval jsem na ZŠ Chlumec nad Cidlinou od 1.9. 2018 do 30.6. 2027.
                </span>
              </div>
            </div>
          </div>

          {/* Osobní Údaje */}
          <div className="flex flex-col">
            <span className="text-xs font-semibold tracking-[0.15em] uppercase text-black mb-4">
              Detaily
            </span>
            <h3 className="apple-display-md font-semibold text-black mb-6">
              Osobní údaje
            </h3>
            
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 flex flex-col space-y-4">
              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-black mb-1">
                  Datum a místo narození
                </span>
                <span className="text-[17px] font-semibold text-black">
                  17.2. 2012, Hradec Králové
                </span>
              </div>

              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-black mb-1">
                  Státní příslušnost
                </span>
                <span className="text-[17px] font-normal text-black">
                  Čech
                </span>
              </div>

              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-black mb-1">
                  Bydliště
                </span>
                <span className="text-[17px] font-normal text-black">
                  Chlumec nad Cidlinou
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. HOBBIES TILE (Pure White Background) */}
      <section className="w-full bg-white text-black px-6 py-20 md:py-28 border-b border-neutral-200">
        <div className="max-w-5xl mx-auto">
          <span className="text-xs font-semibold tracking-[0.15em] uppercase text-black mb-4 block">
            Zájmy
          </span>
          <h2 className="apple-display-lg font-semibold text-black mb-12">
            Mé koníčky
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basketbal */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6">
              <h3 className="text-[17px] font-semibold text-black mb-2">Basketbal</h3>
              <p className="text-[14px] leading-[1.43] text-black">
                Basketbal je mou vášní od dětství. Rád trávím čas na hřišti nebo sleduji zápasy svých oblíbených týmů.
              </p>
            </div>

            {/* Rybaření */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6">
              <h3 className="text-[17px] font-semibold text-black mb-2">Rybaření</h3>
              <p className="text-[14px] leading-[1.43] text-black">
                Rybaření mě uklidňuje a přináší mi radost z přírody. Často trávím čas u vody, zkoumám nová místa a lovím ryby.
              </p>
            </div>

            {/* Programování */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6">
              <h3 className="text-[17px] font-semibold text-black mb-2">Programování</h3>
              <p className="text-[14px] leading-[1.43] text-black">
                Programování je mou profesní i zájmovou oblastí. Zvláště se věnuji programovacímu jazyku C# a rád vytvářím vlastní projekty.
              </p>
            </div>

            {/* Počítačové hry */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6">
              <h3 className="text-[17px] font-semibold text-black mb-2">Počítačové hry</h3>
              <p className="text-[14px] leading-[1.43] text-black">
                Počítačové hry jsou mým oblíbeným způsobem, jak relaxovat a bavit se. Rád objevuji nové tituly a soutěžím online.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. CONTACT TILE (Pure White Background) */}
      <section className="w-full bg-white text-black px-6 py-16 md:py-24">
        <div className="max-w-4xl mx-auto flex flex-col items-center">
          <span className="text-xs font-semibold tracking-[0.15em] uppercase text-black mb-4">
            Spojení
          </span>
          <h2 className="apple-display-lg font-semibold text-black mb-12 text-center">
            Kontakt
          </h2>
          
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {/* Discord */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 flex flex-col items-center justify-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-black mb-2">
                Discord
              </span>
              <span className="text-[16px] font-medium text-black">
                cekkicz
              </span>
            </div>

            {/* Email */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 flex flex-col items-center justify-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-black mb-2">
                Email
              </span>
              <a
                href="mailto:cekki@whoisalmo.cz"
                className="text-[15px] font-medium text-primary hover:underline"
              >
                cekki@whoisalmo.cz
              </a>
            </div>

            {/* Facebook */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 flex flex-col items-center justify-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-black mb-2">
                Facebook
              </span>
              <a
                href="https://facebook.com/tadeas.grigori.9/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[15px] font-medium text-primary hover:underline"
              >
                Tadeáš Grigori
              </a>
            </div>

            {/* Instagram */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 flex flex-col items-center justify-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-black mb-2">
                Instagram
              </span>
              <a
                href="https://instagram.com/tad3as_g"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[15px] font-medium text-primary hover:underline"
              >
                @tad3as_g
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
