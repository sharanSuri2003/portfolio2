"use client";

import {
  type CSSProperties,
  type MouseEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

type BarId = "paan" | "rabri" | "coffee" | "nutty" | "crunch";
type CartItemKey =
  | BarId
  | "hamper"
  | "regional"
  | "allinone"
  | "gifting"
  | "mint"
  | "onion";

interface BarProduct {
  id: BarId;
  name: string;
  spr: string;
  ph: string;
  line: string;
  alt: string;
}

interface FlyData {
  x: number;
  y: number;
  tx: number;
  ty: number;
  k: string;
  spr: string;
  w: number;
  s0: number;
  s1: number;
  pk: number;
}

const BARS: BarProduct[] = [
  {
    id: "paan",
    name: "Choco Paan",
    spr: "s-paan",
    ph: "/demos/harmony-chocolates/photos/paan.webp",
    line: "Shaadi ke baad wala meetha paan, ab bar mein.",
    alt: "Harmony Choco Paan pack and bar with paan leaves",
  },
  {
    id: "rabri",
    name: "Rabri Elaichi",
    spr: "s-kulhad",
    ph: "/demos/harmony-chocolates/photos/rabri.webp",
    line: "Rabri ki malai, elaichi ki khushboo.",
    alt: "Harmony Rabri Elaichi pack, white chocolate with cardamom",
  },
  {
    id: "coffee",
    name: "Dark Chocoffee",
    spr: "s-bean",
    ph: "/demos/harmony-chocolates/photos/coffee.webp",
    line: "Dark chocolate meets coffee. Late-night study fuel.",
    alt: "Harmony Dark Chocoffee pack and bar with coffee beans",
  },
  {
    id: "nutty",
    name: "Nutty Forest",
    spr: "s-nut",
    ph: "/demos/harmony-chocolates/photos/nutty.webp",
    line: "Nutty, rich and thoda sa wild.",
    alt: "Harmony Nutty Forest pack and bar with makhana",
  },
  {
    id: "crunch",
    name: "Crunch",
    spr: "s-crunch",
    ph: "/demos/harmony-chocolates/photos/crunch.webp",
    line: "Har bite mein crunch. Sound on.",
    alt: "Harmony Crunch pack and bar with rice crispies",
  },
];

const BAR_BY_ID: Record<BarId, BarProduct> = {
  paan: BARS[0],
  rabri: BARS[1],
  coffee: BARS[2],
  nutty: BARS[3],
  crunch: BARS[4],
};

const ITEM_NAMES: Record<CartItemKey, string> = {
  paan: "Choco Paan",
  rabri: "Rabri Elaichi",
  coffee: "Dark Chocoffee",
  nutty: "Nutty Forest",
  crunch: "Crunch",
  hamper: "Your own hamper",
  regional: "Regional Combo (Pack of 3)",
  allinone: "All-in-One Combo Pack",
  gifting: "Gifting Hamper",
  mint: "Mint & Pudina Makhana",
  onion: "Onion & Cheese Makhana",
};

const ITEM_PRICES: Record<CartItemKey, number> = {
  paan: 200,
  rabri: 200,
  coffee: 200,
  nutty: 200,
  crunch: 200,
  hamper: 549,
  regional: 549,
  allinone: 899,
  gifting: 999,
  mint: 199,
  onion: 199,
};

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

const PHOTO_FLY_KEYS = new Set<CartItemKey>([
  "paan",
  "rabri",
  "coffee",
  "nutty",
  "crunch",
  "gifting",
]);

const ALL_SEEN: Record<string, boolean> = {
  l0: true,
  l1: true,
  l2: true,
  l3: true,
  l4: true,
  ham: true,
  gift: true,
  mk: true,
  r0: true,
  r1: true,
  r2: true,
  ft: true,
};

const TICKER_ITEMS = [
  "Handcrafted premium chocolates",
  "Free Delivery across India",
  "Hygienic",
  "Homemade",
  "Healthy",
  "Fresh",
  "Perfect for gifting",
];

const REVIEWS = [
  {
    key: "r0",
    name: "Ananya Verma",
    quote:
      "“What really stood out for me was the flavour. The Rabri Elaichi taste is so rich and authentic—it actually reminds you of traditional Indian desserts. Easily my personal favourite and something I'll order again.”",
  },
  {
    key: "r1",
    name: "Priya Rajput",
    quote:
      "“Bought this as a gift and the reaction was priceless. Everything from presentation to quality was perfect. Highly recommend for special occasions.”",
  },
  {
    key: "r2",
    name: "Neha Sharma",
    quote:
      "“Delivery was on time and the product looked exactly like the pictures. Customer support also responded quickly when I had a small query. Very satisfied overall.”",
  },
];

export default function HarmonyStorefront() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fxRef = useRef<Record<string, number>>({});
  const ordRef = useRef<Record<string, number>>({});
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const mailTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [stage, setStage] = useState({ sel: 0, prev: 0, tick: 0 });
  const [playing, setPlaying] = useState(true);
  const [intro, setIntro] = useState(true);
  const [past, setPast] = useState(false);

  const [cart, setCart] = useState<Partial<Record<CartItemKey, number>>>({});
  const [bump, setBump] = useState(0);
  const [lastAdd, setLastAdd] = useState<CartItemKey | "">("");
  const [addTick, setAddTick] = useState(0);
  const [late, setLate] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);

  const [fly, setFly] = useState<FlyData | null>(null);
  const [flyTick, setFlyTick] = useState(0);

  const [hamper, setHamper] = useState<BarId[]>([]);
  const hamperRef = useRef<BarId[]>(hamper);
  hamperRef.current = hamper;
  const [lastHamperMix, setLastHamperMix] = useState<string>("");
  const [hTick, setHTick] = useState(0);

  const [mk, setMk] = useState<"mint" | "onion" | "">("");
  const [mkT, setMkT] = useState(0);

  const [boxTaps, setBoxTaps] = useState(0);
  const [mailLbl, setMailLbl] = useState("Copy");
  const [mailCount, setMailCount] = useState(0);

  const [seen, setSeen] = useState<Record<string, boolean>>({});
  const [, setPing] = useState(0);

  const markFx = useCallback((key: string) => {
    fxRef.current[key] = Date.now();
  }, []);

  const isLive = (key: string, ms: number): boolean => {
    const t = fxRef.current[key];
    return Boolean(t && Date.now() - t < ms);
  };

  const scheduleRepaint = useCallback((ms: number) => {
    const id = setTimeout(() => {
      setPing(Date.now());
    }, ms);
    timersRef.current.push(id);
  }, []);

  const flyFrom = useCallback(
    (
      key: CartItemKey,
      event?: MouseEvent<HTMLButtonElement>,
      selector?: string
    ): FlyData | null => {
      try {
        if (
          typeof window === "undefined" ||
          (window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        ) {
          return null;
        }
        const root = rootRef.current;
        const el = selector
          ? root?.querySelector(selector) ?? document.querySelector(selector)
          : event?.currentTarget ?? null;
        if (!el || !el.getBoundingClientRect) return null;

        const r = el.getBoundingClientRect();
        let tx = window.innerWidth - 40;
        let ty = 40;
        const target =
          root?.querySelector(".dock .dbar .spr") ??
          root?.querySelector(".cartb .spr");
        if (target) {
          const q = target.getBoundingClientRect();
          if (q.width && q.bottom > 0 && q.top < window.innerHeight) {
            tx = q.left + q.width / 2;
            ty = q.top + q.height / 2;
          }
        }
        const isPhoto = PHOTO_FLY_KEYS.has(key);
        const isSquare = key === "mint" || key === "onion";
        const isHero = selector === ".arena .shot";
        return {
          x: Math.round(r.left + r.width / 2),
          y: Math.round(r.top + r.height / 2),
          tx: Math.round(tx),
          ty: Math.round(ty),
          k: isPhoto ? "pbg fb" : isSquare ? "pbg fq" : "spr",
          spr: isPhoto || isSquare ? `p-${key}` : "s-gift",
          w: isHero
            ? Math.min(240, Math.round(r.width * 0.6))
            : isSquare
              ? 48
              : 64,
          s0: isHero ? 1 : 1.5,
          s1: isHero ? 0.12 : 0.35,
          pk: isHero && window.innerWidth >= 980 ? -140 : -90,
        };
      } catch {
        return null;
      }
    },
    []
  );

  const pick = useCallback(
    (index: number, user: boolean) => {
      setStage((current) => {
        if (index === current.sel && !user) return current;
        return { sel: index, prev: current.sel, tick: current.tick + 1 };
      });
      if (user) setPlaying(false);
      markFx("swap");
      scheduleRepaint(680);
    },
    [markFx, scheduleRepaint]
  );

  const addToCart = useCallback(
    (
      key: CartItemKey,
      event?: MouseEvent<HTMLButtonElement>,
      selector?: string
    ) => {
      const flight = event ? flyFrom(key, event, selector) : null;
      setCart((prevCart) => ({
        ...prevCart,
        [key]: (prevCart[key] || 0) + 1,
      }));
      setBump((b) => b + 1);
      setLastAdd(key);
      setAddTick((t) => t + 1);
      setLate(Boolean(flight));
      if (flight) {
        setFly(flight);
        setFlyTick((t) => t + 1);
        markFx("fly");
        scheduleRepaint(960);
      } else {
        scheduleRepaint(960);
      }
      markFx("add");
    },
    [flyFrom, markFx, scheduleRepaint]
  );

  const decFromCart = useCallback((key: CartItemKey) => {
    setCart((prevCart) => {
      const next = { ...prevCart };
      const qty = (next[key] || 0) - 1;
      if (qty <= 0) {
        delete next[key];
      } else {
        next[key] = qty;
      }
      return next;
    });
  }, []);

  // Scroll listener (dock visibility) + IntersectionObserver (one-shot scroll entrances) + intro timer
  useEffect(() => {
    let pastFlag = false;
    const onScroll = () => {
      const ticker = rootRef.current?.querySelector(".tick");
      const nextPast = ticker
        ? ticker.getBoundingClientRect().top < 120
        : window.scrollY > 600;
      if (nextPast !== pastFlag) {
        pastFlag = nextPast;
        if (nextPast) {
          markFx("dock");
          scheduleRepaint(480);
        }
        setPast(nextPast);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const reduce =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let io: IntersectionObserver | null = null;
    if (reduce || !window.IntersectionObserver) {
      setSeen(ALL_SEEN);
    } else {
      const seenLocal: Record<string, boolean> = {};
      io = new IntersectionObserver(
        (entries) => {
          const added: Record<string, boolean> = {};
          let countNew = 0;
          let lineOrder = 0;
          entries.forEach((entry) => {
            const key = entry.target.getAttribute("data-in");
            if (!key || !entry.isIntersecting || seenLocal[key] || added[key]) {
              return;
            }
            seenLocal[key] = true;
            added[key] = true;
            countNew += 1;
            if (key.startsWith("l")) {
              ordRef.current[key] = lineOrder++;
            }
            markFx(`in${key}`);
            io?.unobserve(entry.target);
          });
          if (countNew > 0) {
            setSeen((prevSeen) => ({ ...prevSeen, ...added }));
            scheduleRepaint(1150);
          }
        },
        { rootMargin: "0px 0px -10% 0px" }
      );

      const els = rootRef.current?.querySelectorAll("[data-in]") ?? [];
      els.forEach((el) => io?.observe(el));
    }

    let introTimer: ReturnType<typeof setTimeout> | null = null;
    if (reduce) {
      setPlaying(false);
      setIntro(false);
    } else {
      introTimer = setTimeout(() => {
        setIntro(false);
      }, 2400);
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      io?.disconnect();
      if (introTimer) clearTimeout(introTimer);
      if (mailTimerRef.current) clearTimeout(mailTimerRef.current);
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, [markFx, scheduleRepaint]);

  // Close expanded cart drawer on Escape
  useEffect(() => {
    if (!dockOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDockOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dockOpen]);

  // Auto-cycling flavour slideshow
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStage((current) => ({
        sel: (current.sel + 1) % BARS.length,
        prev: current.sel,
        tick: current.tick + 1,
      }));
      markFx("swap");
      scheduleRepaint(680);
    }, 3600);
    return () => clearInterval(id);
  }, [playing, markFx, scheduleRepaint]);

  // Derived view state
  const { sel, prev, tick } = stage;
  const inC = (key: string) =>
    seen[key] && isLive(`in${key}`, 1100) ? "in" : "";

  const currentBar = BARS[sel];
  const oddTick = tick % 2 === 1;
  const swapping = isLive("swap", 650);
  const adding = isLive("add", 950);
  const aOdd = addTick % 2 === 1;

  const mkPuffLive = isLive("mkp", 1050);
  const mkPuffCls = mkT % 2 ? "pfA" : "pfB";

  const hamperFull = hamper.length >= 3;
  const hamperNotFull = !hamperFull;
  const hamperAny = hamper.length > 0;

  const cartEntries = (Object.keys(cart) as CartItemKey[]).filter(
    (k) => (cart[k] || 0) > 0
  );
  let count = 0;
  let subtotal = 0;

  const cartItems = cartEntries.map((key) => {
    const q = cart[key] || 0;
    const unitPrice = ITEM_PRICES[key];
    count += q;
    subtotal += unitPrice * q;
    return {
      key,
      name: ITEM_NAMES[key],
      subtitle: key === "hamper" && lastHamperMix ? lastHamperMix : undefined,
      q,
      price: formatInr(unitPrice * q),
    };
  });

  const subText =
    count === 0
      ? "Checkout is off in this concept"
      : `${formatInr(subtotal)}, free delivery`;

  const countText =
    count === 0 ? "Cart is empty" : `${count} ${count === 1 ? "item" : "items"}`;
  const prevCount = Math.max(count - 1, 0);
  const prevText =
    count < 2
      ? "Cart is empty"
      : `${count - 1} ${count === 2 ? "item" : "items"}`;

  const bumpCls = !adding
    ? ""
    : `${late ? "late " : ""}${bump % 2 ? "bumpA" : "bumpB"}`;
  const flyOn = Boolean(fly) && isLive("fly", 950);
  const holdCls = adding && late && isLive("fly", 470) ? "hold" : "";
  const flyCls = flyTick % 2 ? "flyA" : "flyB";

  const dockIn =
    (adding && count === 1) || isLive("dock", 450) ? "dIn" : "";
  const dockShow = (count > 0 && past) || dockOpen;

  const handleToggleDock = () => {
    if (!dockOpen && count === 0) {
      markFx("dock");
      scheduleRepaint(480);
    }
    setDockOpen((open) => !open);
  };

  const handlePickHamper = (barId: BarId) => {
    const current = hamperRef.current;
    if (current.length >= 3) return;
    const next = [...current, barId];
    hamperRef.current = next;
    markFx("hadd");
    scheduleRepaint(620);
    if (next.length === 3) {
      markFx("ham");
      setHTick((t) => t + 1);
      scheduleRepaint(1300);
    }
    setHamper(next);
  };

  const handleRemoveHamperSlot = (index: number) => {
    setHamper((prevHamper) => prevHamper.filter((_, i) => i !== index));
  };

  const handleAddHamper = (e: MouseEvent<HTMLButtonElement>) => {
    if (!hamperFull) return;
    setLastHamperMix(hamper.map((id) => BAR_BY_ID[id].name).join(" · "));
    addToCart("hamper", e);
    setHamper([]);
  };

  const handleClearCart = () => {
    setCart({});
    setLastHamperMix("");
  };

  const handleCopyMail = () => {
    const finish = (ok: boolean) => {
      markFx("mail");
      setMailLbl(ok ? "Copied" : "Select to copy");
      setMailCount((c) => c + 1);
      scheduleRepaint(800);
      if (mailTimerRef.current) clearTimeout(mailTimerRef.current);
      if (ok) {
        mailTimerRef.current = setTimeout(() => {
          setMailLbl("Copy");
        }, 1600);
      }
    };
    try {
      navigator.clipboard
        .writeText("feedback@harmonychocolates.in")
        .then(() => finish(true))
        .catch(() => finish(false));
    } catch {
      finish(false);
    }
  };

  const handleTapBox = () => {
    markFx("box");
    setBoxTaps((n) => n + 1);
    scheduleRepaint(600);
  };

  const boxMsg =
    boxTaps === 0
      ? "Tap to peek."
      : boxTaps < 3
        ? "Locked for now. No spoilers."
        : "Still locked. Check back soon.";

  const flyStyle = fly
    ? ({
        "--fx": `${fly.x}px`,
        "--fy": `${fly.y}px`,
        "--tx": `${fly.tx}px`,
        "--ty": `${fly.ty}px`,
        "--fw": `${fly.w}px`,
        "--s0": fly.s0,
        "--s1": fly.s1,
        "--pk": `${fly.pk}px`,
      } as CSSProperties)
    : undefined;

  return (
    <div ref={rootRef} className={`hc-pg${intro ? " intro" : ""}`}>
      <a className="skip" href="#bars">
        Skip to the bars
      </a>
      <p className="strip">
        Design concept, not the live store. Checkout is off.
      </p>

      <header className="hdr">
        <div className="wrap">
          <a
            className="logo"
            href="#top"
            aria-label="Harmony Chocolates, home"
          >
            <b>Harmony</b>
            <i>by Aayush Sapra</i>
          </a>
          <nav className="nav" aria-label="Sections">
            <a href="#bars">Bars</a>
            <a href="#hamper">Build a hamper</a>
            <a href="#gifting">Gifting</a>
            <a href="#makhana">Makhana</a>
            <a href="#bulk">Bulk orders</a>
          </nav>
          <button
            type="button"
            className="cartb"
            onClick={handleToggleDock}
            aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
            aria-expanded={dockOpen}
          >
            <span className="spr s-bag" aria-hidden="true" />
            <span className="lbl">Cart</span>
            <span
              className={`cnt px ${bumpCls} ${holdCls}`}
              aria-hidden="true"
            >
              <span className="c1">{count}</span>
              <span className="c0">{prevCount}</span>
            </span>
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero with interactive flavour stage */}
        <section className={`hero fl-${currentBar.id}`} aria-labelledby="hh">
          <div
            className={`hbg fl-${swapping ? BARS[prev].id : currentBar.id}`}
            aria-hidden="true"
          />
          <div
            className={`wipe fl-${currentBar.id} ${!swapping ? "" : oddTick ? "wipeA" : "wipeB"}`}
            aria-hidden="true"
          />
          <div className="wrap hgrid">
            <div className="hcopy">
              <h1 id="hh">
                <span>Desi flavours,</span>
                <span>wrapped in</span>
                <span>chocolate.</span>
              </h1>
              <p className="lede">
                Handcrafted bars in <b>Choco Paan, Rabri Elaichi</b> and three
                more. <b>₹200 each.</b>
              </p>
              <p className="perks">
                <span className="spr s-truck" aria-hidden="true" />
                Free Delivery across India
              </p>
            </div>

            <div className={`stage fl-${currentBar.id}`}>
              <div className="segs">
                {BARS.map((bar, i) => {
                  let segCls = i < sel ? "done" : i === sel ? "now" : "todo";
                  if (i === sel && playing) {
                    segCls += oddTick ? " run" : " runB";
                  }
                  return (
                    <button
                      key={bar.id}
                      type="button"
                      className={`seg ${segCls}`}
                      onClick={() => pick(i, true)}
                      aria-label={`Show ${bar.name}`}
                    >
                      <span />
                    </button>
                  );
                })}
                <button
                  type="button"
                  className="playb"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={
                    playing
                      ? "Pause the flavour slideshow"
                      : "Play the flavour slideshow"
                  }
                >
                  {playing ? (
                    <svg
                      viewBox="0 0 4 4"
                      aria-hidden="true"
                      shapeRendering="crispEdges"
                    >
                      <rect
                        x="0"
                        y="0"
                        width="1.4"
                        height="4"
                        fill="currentColor"
                      />
                      <rect
                        x="2.6"
                        y="0"
                        width="1.4"
                        height="4"
                        fill="currentColor"
                      />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 4 4"
                      aria-hidden="true"
                      shapeRendering="crispEdges"
                    >
                      <rect
                        x="0"
                        y="0"
                        width="1"
                        height="4"
                        fill="currentColor"
                      />
                      <rect
                        x="1"
                        y="0.5"
                        width="1"
                        height="3"
                        fill="currentColor"
                      />
                      <rect
                        x="2"
                        y="1"
                        width="1"
                        height="2"
                        fill="currentColor"
                      />
                      <rect
                        x="3"
                        y="1.5"
                        width="1"
                        height="1"
                        fill="currentColor"
                      />
                    </svg>
                  )}
                </button>
              </div>

              <div className="arena">
                <span className="halo" aria-hidden="true" />
                <span className="floor" aria-hidden="true" />
                <span
                  className={`orb o1 spr ${currentBar.spr}`}
                  aria-hidden="true"
                />
                <span className="orb o2 spr s-spark" aria-hidden="true" />
                <span
                  className={`orb o3 spr ${currentBar.spr}`}
                  aria-hidden="true"
                />
                <span className="orb k1 spr s-spark" aria-hidden="true" />
                <span className="orb k2 spr s-heart" aria-hidden="true" />
                <div
                  className={`shot sh-${currentBar.id} ${swapping ? (oddTick ? "dropA" : "dropB") : ""}`}
                >
                  <img
                    className="pho"
                    src={currentBar.ph}
                    alt={currentBar.alt}
                    loading="eager"
                  />
                  <span
                    className={`gl m-${currentBar.id}`}
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div
                className={`who ${swapping ? (oddTick ? "swapA" : "swapB") : ""}`}
                aria-live={playing ? "off" : "polite"}
              >
                <p className="fname">{currentBar.name}</p>
                <p>{currentBar.line}</p>
              </div>

              <div className="buy">
                <span className="pr">
                  <span className="px pc">₹200</span>
                  <span className="fd">Free delivery</span>
                </span>
                <button
                  type="button"
                  className="btn"
                  onClick={(e) => addToCart(currentBar.id, e, ".arena .shot")}
                >
                  Add to cart
                </button>
              </div>

              <div
                className="chips"
                role="group"
                aria-label="Choose a flavour"
              >
                {BARS.map((bar, i) => (
                  <button
                    key={bar.id}
                    type="button"
                    className={`chip${i === sel ? " on" : ""}`}
                    onClick={() => pick(i, true)}
                    aria-pressed={i === sel}
                    aria-label={bar.name}
                  >
                    <span className={`spr ${bar.spr}`} aria-hidden="true" />
                  </button>
                ))}
              </div>

              <a className="seeall" href="#bars">
                Compare all five
              </a>
            </div>
          </div>
        </section>

        {/* Gold marquee strip */}
        <div className={`tick${playing ? "" : " still"}`}>
          <p className="sr">
            Handcrafted premium chocolates. Free Delivery across India.
            Hygienic, homemade, healthy, fresh. Perfect for gifting.
          </p>
          <div className="track" aria-hidden="true">
            <ul>
              {TICKER_ITEMS.map((item) => (
                <li key={`a-${item}`}>{item}</li>
              ))}
            </ul>
            <ul>
              {TICKER_ITEMS.map((item) => (
                <li key={`b-${item}`}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Five-bar lineup */}
        <section className="sec light" id="bars" aria-labelledby="bh">
          <div className="wrap lin">
            <div className={`head ${inC("l0")}`}>
              <h2 id="bh">
                <span className="nw">
                  <span className="hs spr s-stack" aria-hidden="true" />
                  Pick
                </span>{" "}
                your bar
              </h2>
              <p>
                Five flavours, all ₹200. Desi favourites, made into chocolate by
                hand.
              </p>
              <p className="stamp">
                <span className="spr s-truck" aria-hidden="true" />
                <span>
                  <b>₹200 each.</b> Free Delivery across India.
                </span>
              </p>
            </div>
            <ul className="rows">
              {BARS.map((bar, i) => {
                const key = `l${i}`;
                const rowInCls = inC(key)
                  ? `in d${Math.min(ordRef.current[key] || 0, 4)}`
                  : "";
                const plusCls =
                  adding && lastAdd === bar.id
                    ? aOdd
                      ? "plusA"
                      : "plusB"
                    : "plusOff";
                return (
                  <li
                    key={bar.id}
                    className={`row fl-${bar.id} ${rowInCls}`}
                    data-in={key}
                  >
                    <span className="tile">
                      <img
                        className="tp"
                        src={bar.ph}
                        alt={bar.alt}
                        decoding="async"
                      />
                      <span
                        className={`spr ing ${bar.spr}`}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="txt">
                      <h3>{bar.name}</h3>
                      <p>{bar.line}</p>
                    </div>
                    <div className="rbuy">
                      <span className="pcw">
                        <span className="px pc">₹200</span>
                      </span>
                      <button
                        type="button"
                        className="btn dk sm"
                        onClick={(e) =>
                          addToCart(bar.id, e, `.row.fl-${bar.id} .tp`)
                        }
                        aria-label={`Add ${bar.name} to cart`}
                      >
                        Add
                      </button>
                      <span className={`plus ${plusCls}`} aria-hidden="true">
                        <span className="spr s-coin" />
                        +1
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Interactive 3-slot hamper builder */}
        <section className="sec ham" id="hamper" aria-labelledby="hamh">
          <div className="wrap hamg">
            <div className={`head ${inC("ham")}`}>
              <h2 id="hamh">
                <span className="nw">
                  <span className="hs spr s-bow" aria-hidden="true" />
                  Make
                </span>{" "}
                your own hamper
              </h2>
              <p>
                Fill three slots with any bars you like. Tap a filled slot to
                take it out.
              </p>
            </div>

            <div
              className={`hbox${hamperFull ? " glow" : ""} ${inC("ham")}`}
              data-in="ham"
            >
              <span className="rbv" aria-hidden="true" />
              <span className="rbh" aria-hidden="true" />
              <span
                className={`lid ${
                  hamperFull && isLive("ham", 1250)
                    ? hTick % 2
                      ? "lidA"
                      : "lidB"
                    : ""
                }`}
                aria-hidden="true"
              >
                <span className="bow spr s-bow" />
              </span>

              <div className="slots">
                {[0, 1, 2].map((i) => {
                  const id = hamper[i];
                  const bar = id ? BAR_BY_ID[id] : null;
                  const landCls =
                    isLive("hadd", 600) && i === hamper.length - 1
                      ? "land"
                      : "";
                  if (bar) {
                    return (
                      <button
                        key={`slot-${i}`}
                        type="button"
                        className={`slot full fl-${bar.id}`}
                        onClick={() => handleRemoveHamperSlot(i)}
                        aria-label={`Remove ${bar.name} from slot ${i + 1}`}
                      >
                        <img
                          className={`mp ${landCls}`}
                          src={bar.ph}
                          alt=""
                          decoding="async"
                        />
                        <span className="x">{bar.name}</span>
                      </button>
                    );
                  }
                  return (
                    <div key={`slot-${i}`} className="slot empty">
                      <span className="q">?</span>
                      Slot {i + 1}
                    </div>
                  );
                })}
              </div>

              <div
                className={`burst ${
                  hamperFull && isLive("ham", 1000)
                    ? hTick % 2
                      ? "bA"
                      : "bB"
                    : ""
                }`}
                aria-hidden="true"
              >
                <span className="spr s-spark" />
                <span className="spr s-heart" />
                <span className="spr s-coin" />
                <span className="spr s-spark" />
                <span className="spr s-heart" />
                <span className="spr s-spark" />
                <span className="spr s-coin" />
                <span className="spr s-spark" />
              </div>
            </div>

            <div className="hctl">
              <div className="meter">
                <span className="pips">
                  {[0, 1, 2].map((i) => (
                    <i
                      key={`pip-${i}`}
                      className={i < hamper.length ? "on" : ""}
                    />
                  ))}
                </span>
                <span aria-live="polite">
                  {hamperFull
                    ? "3 of 3 picked"
                    : `${hamper.length} of 3 picked, ${3 - hamper.length} to go`}
                </span>
              </div>

              <div
                className="pick"
                role="group"
                aria-label="Add a bar to your hamper"
              >
                {BARS.map((bar) => (
                  <button
                    key={bar.id}
                    type="button"
                    className="pk"
                    onClick={() => handlePickHamper(bar.id)}
                    disabled={hamperFull}
                  >
                    <span className={`spr ${bar.spr}`} aria-hidden="true" />
                    {bar.name}
                  </button>
                ))}
              </div>

              <div className="hend">
                {hamperFull && <span className="ready">Hamper ready</span>}
                <span className="price-grp">
                  <span className="price-tag">{formatInr(ITEM_PRICES.hamper)}</span>
                  <span className="price-mrp" aria-label="Regular price ₹600">
                    ₹600
                  </span>
                  <span className="price-save">Save ₹51</span>
                </span>
                <button
                  type="button"
                  className="btn"
                  onClick={handleAddHamper}
                  disabled={hamperNotFull}
                >
                  {hamperFull
                    ? "Add hamper to cart"
                    : `Pick ${3 - hamper.length} more to add`}
                </button>
                {hamperAny && (
                  <button
                    type="button"
                    className="linkb"
                    onClick={() => setHamper([])}
                  >
                    Start over
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Gifting combos */}
        <section className="sec light" id="gifting" aria-labelledby="gh">
          <div className="wrap">
            <div className={`head ${inC("gift")}`}>
              <h2 id="gh">
                <span className="nw">
                  <span className="hs spr s-heart" aria-hidden="true" />
                  Gifting,
                </span>{" "}
                sorted
              </h2>
              <p>Perfect for gifting. Made with Love, Made for Love.</p>
            </div>

            <div className="gift">
              <article className="feat">
                <figure className={`gimg ${inC("gift")}`} data-in="gift">
                  <img
                    src="/demos/harmony-chocolates/photos/gifting.webp"
                    alt="Harmony's Celebration with Harmony gift hamper box, with chocolates around it"
                    width={760}
                    height={637}
                    decoding="async"
                  />
                  <figcaption className="cap">Harmony gift hamper</figcaption>
                  <span className="spr s-spark k" aria-hidden="true" />
                  <span className="spr s-spark k k2" aria-hidden="true" />
                </figure>
                <div className="fc">
                  <q>Love, Wrapped in Chocolate.</q>
                  <p className="pkn">Gifting Hampers</p>
                  <p className="sub">
                    For birthdays, Rakhi, Diwali and thank-yous.
                  </p>
                  <div className="act">
                    <span className="price-grp">
                      <span className="price-tag">
                        {formatInr(ITEM_PRICES.gifting)}
                      </span>
                      <span className="price-mrp" aria-label="Regular price ₹1,150">
                        ₹1,150
                      </span>
                    </span>
                    <button
                      type="button"
                      className="btn"
                      onClick={(e) => addToCart("gifting", e, ".gimg img")}
                    >
                      Add to cart
                    </button>
                  </div>
                </div>
              </article>

              <article className="mini2 m-gold">
                <span className="spr s-stack" aria-hidden="true" />
                <h3>Regional Combo</h3>
                <p>A taste of India&apos;s streets in every bite. Pack of 3.</p>
                <div className="act">
                  <span className="price-grp">
                    <span className="price-tag">
                      {formatInr(ITEM_PRICES.regional)}
                    </span>
                    <span className="price-mrp" aria-label="Regular price ₹600">
                      ₹600
                    </span>
                  </span>
                  <button
                    type="button"
                    className="btn dk sm"
                    onClick={(e) => addToCart("regional", e)}
                  >
                    Add to cart
                  </button>
                </div>
              </article>

              <article className="mini2 m-line">
                <span className="spr s-gift" aria-hidden="true" />
                <h3>All-in-One Combo Pack</h3>
                <p>For the friend who can never pick just one.</p>
                <div className="act">
                  <span className="price-grp">
                    <span className="price-tag">
                      {formatInr(ITEM_PRICES.allinone)}
                    </span>
                    <span className="price-mrp" aria-label="Regular price ₹1,000">
                      ₹1,000
                    </span>
                  </span>
                  <button
                    type="button"
                    className="btn dk sm"
                    onClick={(e) => addToCart("allinone", e)}
                  >
                    Add to cart
                  </button>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Makhana savoury break */}
        <section className="sec mk" id="makhana" aria-labelledby="mh">
          <div className="wrap mkg">
            <div className={`head ${inC("mk")}`}>
              <h2 id="mh">
                <span className="nw">
                  <span className="hs spr s-makhana" aria-hidden="true" />
                  Chocolate
                </span>{" "}
                se break? Makhana.
              </h2>
              <p>
                Roasted fox nuts in two flavours, for when you want something
                crunchy and savoury.
              </p>
            </div>

            <ul className={`mlist ${inC("mk")}`} data-in="mk">
              <li className="mkc mk-mint">
                <div
                  className={`mph ${mkPuffLive && mk === "mint" ? mkPuffCls : ""}`}
                >
                  <img
                    src="/demos/harmony-chocolates/photos/mint.webp"
                    alt="Harmony Pudina Makhana jar, mint flavour, with fresh mint leaves"
                    width={476}
                    height={476}
                    decoding="async"
                  />
                  <span className="spr s-makhana puff" aria-hidden="true" />
                  <span className="spr s-makhana puff" aria-hidden="true" />
                  <span className="spr s-makhana puff" aria-hidden="true" />
                </div>
                <h3>Mint &amp; Pudina Flavored Makhana</h3>
                <div className="act">
                  <span className="price-tag">{formatInr(ITEM_PRICES.mint)}</span>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={(e) => {
                      markFx("mkp");
                      setMk("mint");
                      setMkT((t) => t + 1);
                      scheduleRepaint(1080);
                      addToCart("mint", e, ".mk-mint img");
                    }}
                  >
                    Add to cart
                  </button>
                </div>
              </li>

              <li className="mkc mk-onion">
                <div
                  className={`mph ${mkPuffLive && mk === "onion" ? mkPuffCls : ""}`}
                >
                  <img
                    src="/demos/harmony-chocolates/photos/onion.webp"
                    alt="Harmony Onion n Cheese Makhana jar on a kitchen table"
                    width={426}
                    height={426}
                    decoding="async"
                  />
                  <span className="spr s-makhana puff" aria-hidden="true" />
                  <span className="spr s-makhana puff" aria-hidden="true" />
                  <span className="spr s-makhana puff" aria-hidden="true" />
                </div>
                <h3>Onion &amp; Cheese Flavored Makhana</h3>
                <div className="act">
                  <span className="price-tag">{formatInr(ITEM_PRICES.onion)}</span>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={(e) => {
                      markFx("mkp");
                      setMk("onion");
                      setMkT((t) => t + 1);
                      scheduleRepaint(1080);
                      addToCart("onion", e, ".mk-onion img");
                    }}
                  >
                    Add to cart
                  </button>
                </div>
              </li>
            </ul>
          </div>
        </section>

        {/* Customer reviews */}
        <section className="sec" id="reviews" aria-labelledby="rh">
          <div className="wrap">
            <div className={`head ${inC("r0")}`}>
              <h2 id="rh">
                <span className="nw">
                  <span className="hs spr s-speech" aria-hidden="true" />
                  Log
                </span>{" "}
                kya bol rahe hain
              </h2>
              <p className="note">
                Real reviews from harmonychocolates.in, word for word.
              </p>
              <p className="swipe" aria-hidden="true">
                Swipe{" "}
                <svg
                  viewBox="0 0 4 7"
                  aria-hidden="true"
                  shapeRendering="crispEdges"
                >
                  <path
                    d="M0 0h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1z"
                    fill="currentColor"
                  />
                </svg>
              </p>
            </div>

            <div
              className="revs"
              tabIndex={0}
              role="region"
              aria-label="Customer reviews"
            >
              {REVIEWS.map((review) => (
                <figure
                  key={review.key}
                  className={`dlg ${inC(review.key)}`}
                  data-in={review.key}
                >
                  <figcaption className="nm">{review.name}</figcaption>
                  <blockquote>{review.quote}</blockquote>
                  <span className="spr s-arrow" aria-hidden="true" />
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* Bulk orders & mystery teaser box */}
        <section className="sec bulk" id="bulk" aria-labelledby="kh">
          <div className="wrap bk">
            <div>
              <h2 id="kh">
                <span className="nw">
                  <span className="hs spr s-box qb" aria-hidden="true" />
                  Shaadi,
                </span>{" "}
                Diwali, office?
              </h2>
              <p>
                Harmony takes bulk and corporate orders. Tell them the occasion
                and how many boxes you need.
              </p>
              <button type="button" className="mail" onClick={handleCopyMail}>
                <span className="ma">
                  <span>feedback@</span>
                  <span>harmonychocolates.in</span>
                </span>
                <span className="cp" aria-live="polite">
                  {mailLbl}
                </span>
                <span
                  className={`spr s-coin mc ${
                    mailLbl === "Copied" && isLive("mail", 750)
                      ? mailCount % 2
                        ? "mcA"
                        : "mcB"
                      : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <button
              type="button"
              className={`soon ${
                !isLive("box", 550) ? "" : boxTaps % 2 ? "shA" : "shB"
              }`}
              onClick={handleTapBox}
              aria-label="Mystery box: something new is coming"
            >
              <span className="spr s-box" aria-hidden="true" />
              <span>
                <b>Something new is coming.</b>
                <span className="t">{boxMsg}</span>
              </span>
            </button>
          </div>
        </section>
      </main>

      <footer className={`ft ${inC("ft")}`} data-in="ft">
        <div className="wrap fgrid">
          <div>
            <p className="big" aria-hidden="true">
              Harmony
            </p>
            <p className="tag">Love, Wrapped in Chocolate.</p>
            <div className="fine">
              <p>
                Premium chocolate crafted for moments that matter. Harmony
                Chocolates by Aayush Sapra.
              </p>
              <p>
                This page is a design concept, not the official store. Combo,
                hamper, and makhana prices shown are indicative placeholders and
                nothing here can be bought.
              </p>
              <p>
                Product photos: Harmony Chocolates (harmonychocolates.in and
                their IndiaMART listing).
              </p>
            </div>
          </div>

          <div className="fr">
            <div className="parade" aria-hidden="true">
              <span className="pbg p-paan fl-paan" />
              <span className="pbg p-rabri fl-rabri" />
              <span className="pbg p-coffee fl-coffee" />
              <span className="pbg p-nutty fl-nutty" />
              <span className="pbg p-crunch fl-crunch" />
            </div>
            <a className="totop" href="#top">
              Back to top{" "}
              <svg
                viewBox="0 0 4 7"
                aria-hidden="true"
                shapeRendering="crispEdges"
              >
                <path
                  d="M0 0h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1z"
                  fill="currentColor"
                />
              </svg>
            </a>
          </div>
        </div>
      </footer>

      {/* Parabolic fly-to-cart sprite layer */}
      {flyOn && fly && (
        <div
          className={`flyl ${flyCls}`}
          style={flyStyle}
          aria-hidden="true"
        >
          <span className="fx1">
            <span className="fy1">
              <span className={`fsp ${fly.k} ${fly.spr}`} />
            </span>
          </span>
          <span className="lnd">
            <span className="spr s-coin" />
            <span className="spr s-coin" />
            <span className="spr s-coin" />
          </span>
        </div>
      )}

      {/* Sticky floating cart dock */}
      {dockShow && (
        <div className="dock">
          <div className={`dockc ${dockIn}`} role="region" aria-label="Cart">
            <button
              type="button"
              className="dbar"
              onClick={handleToggleDock}
              aria-expanded={dockOpen}
            >
              <span
                className={`spr s-bag ${bumpCls}`}
                aria-hidden="true"
              />
              <span className={`sum ${holdCls}`} aria-live="polite">
                <span className="c1">{countText}</span>
                <span className="c0" aria-hidden="true">
                  {prevText}
                </span>
                <small>{subText}</small>
              </span>
              <svg
                className={`chev${dockOpen ? "" : " up"}`}
                viewBox="0 0 5 3"
                aria-hidden="true"
                shapeRendering="crispEdges"
              >
                <rect x="0" y="0" width="1" height="1" fill="currentColor" />
                <rect x="4" y="0" width="1" height="1" fill="currentColor" />
                <rect x="1" y="1" width="1" height="1" fill="currentColor" />
                <rect x="3" y="1" width="1" height="1" fill="currentColor" />
                <rect x="2" y="2" width="1" height="1" fill="currentColor" />
              </svg>
            </button>

            {dockOpen && (
              <div className="dlist">
                {count === 0 && (
                  <p className="empty">
                    Your cart is empty. Pick a bar up top.
                  </p>
                )}
                <ul>
                  {cartItems.map((it) => (
                    <li key={it.key}>
                      <span className="nm2">
                        {it.name}
                        {it.subtitle ? <small>{it.subtitle}</small> : null}
                      </span>
                      <span className="px">{it.price}</span>
                      <span className="qty">
                        <button
                          type="button"
                          onClick={() => decFromCart(it.key)}
                          aria-label={`Remove one ${it.name}`}
                        >
                          −
                        </button>
                        <span className="px">{it.q}</span>
                        <button
                          type="button"
                          onClick={() => addToCart(it.key)}
                          aria-label={`Add one more ${it.name}`}
                        >
                          +
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="co">
                  {count > 0 && (
                    <div className="co-meta">
                      <span>Subtotal · {formatInr(subtotal)}</span>
                      <button
                        type="button"
                        className="co-clear"
                        onClick={handleClearCart}
                      >
                        Clear cart
                      </button>
                    </div>
                  )}
                  <button type="button" className="btn dk" disabled>
                    Checkout
                  </button>
                  <p className="note">
                    Checkout is switched off in this concept.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
