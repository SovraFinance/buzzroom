/* eslint-disable no-console */
/**
 * BUZZROOM v2 seed — demo content for the public site + BUZZROOM STUDIO CMS.
 * All articles, authors, quizzes, events and statistics are FICTIONAL sample
 * material created for demonstration purposes.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedSlideshows } from "./seed-slideshows-shared";
import { randomBytes } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { PERMISSIONS, ROLE_PERMISSIONS } from "../src/lib/permissions";
import { getStorage } from "../src/lib/storage";
import type { UserRole } from "@prisma/client";

const prisma = new PrismaClient();

const SEED_ARTICLES_DIR = path.resolve(__dirname, "../storage/seed/articles");
const SEED_AVATARS_DIR = path.resolve(__dirname, "../storage/seed/avatars");
const SEED_EXPERIENCE_DIR = path.resolve(__dirname, "../storage/seed/experience");

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

let counter = 0;
function uid(prefix: string): string {
  counter += 1;
  return `${prefix}-seed-${counter.toString().padStart(3, "0")}-${randomBytes(4).toString("hex")}`;
}

function slugify(input: string): string {
  return input.toLowerCase().replace(/['"–—]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);
}

function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 24 * 3600 * 1000);
}
function daysFromNow(n: number): Date {
  return new Date(Date.now() + n * 24 * 3600 * 1000);
}
function hoursFromNow(n: number): Date {
  return new Date(Date.now() + n * 3600 * 1000);
}

async function importSeedImage(dir: string, filename: string): Promise<string> {
  const id = uid("media");
  const storageKey = `2026/01/${id}-${filename}`;
  try {
    const buffer = await fs.readFile(path.join(dir, filename));
    await getStorage().put(storageKey, buffer);
    await prisma.mediaAsset.create({
      data: {
        id,
        kind: "IMAGE",
        mimeType: filename.endsWith(".jpg") || filename.endsWith(".jpeg") ? "image/jpeg" : "image/png",
        size: buffer.length,
        width: 1400,
        height: 933,
        originalName: filename,
        storageKey,
        alt: "Fictional demonstration photography for BUZZROOM demo content",
      },
    });
    return id;
  } catch {
    console.warn(`  ! missing seed image ${filename} — skipped`);
    return "";
  }
}

const p = (...paragraphs: string[]) => paragraphs.map((t) => `<p>${t}</p>`).join("");
const h2 = (t: string) => `<h2>${t}</h2>`;
const h3 = (t: string) => `<h3>${t}</h3>`;
const quote = (t: string) => `<blockquote><p>${t}</p></blockquote>`;
const ul = (...items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;

// ---------------------------------------------------------------------------
// categories — v2 navigation order
// ---------------------------------------------------------------------------

const CATEGORIES = [
  { name: "Entertainment", slug: "entertainment", color: "#7657FF", order: 1, description: "Movies, music, streaming and the fandoms that run the internet.", seoTitle: "Entertainment — movies, music and fandoms", seoDescription: "Movies, music, streaming and the fandoms that run the internet — decoded daily." },
  { name: "Culture", slug: "culture", color: "#FF65B7", order: 2, description: "Fashion, aesthetics, identity and the micro-communities deciding what's next.", seoTitle: "Culture — fashion, aesthetics and identity", seoDescription: "Fashion, aesthetics, identity and the micro-communities deciding what's next." },
  { name: "Lifestyle", slug: "lifestyle", color: "#00B39F", order: 3, description: "Food, travel, wellness and the rituals of living extremely online.", seoTitle: "Lifestyle — food, travel and wellness", seoDescription: "Food, travel, wellness and the rituals of living extremely online." },
  { name: "Tech", slug: "tech", color: "#4263FF", order: 4, description: "AI, platforms, gadgets and the code rewiring daily life.", seoTitle: "Tech — AI, platforms and gadgets", seoDescription: "AI, platforms, gadgets and the code rewiring daily life." },
  { name: "News", slug: "news", color: "#FF713D", order: 5, description: "Fast, verified reporting on the stories shaking the internet right now.", seoTitle: "News — breaking internet stories", seoDescription: "Fast, verified reporting on the stories shaking the internet right now." },
  { name: "Music", slug: "music", color: "#D9FF57", order: 6, description: "Drops, tours, scenes and the songs your feed can't stop playing.", seoTitle: "Music — drops, tours and scenes", seoDescription: "Drops, tours, scenes and the songs your feed can't stop playing." },
  { name: "Gaming", slug: "gaming", color: "#F2C94C", order: 7, description: "Esports, consoles, indie gems and the culture around the lobby.", seoTitle: "Gaming — esports, consoles and indie gems", seoDescription: "Esports, consoles, indie gems and the culture around the lobby." },
  { name: "Business", slug: "business", color: "#00A0A8", order: 8, description: "The money moving through internet culture: creators, startups and platforms.", seoTitle: "Business — the creator economy, decoded", seoDescription: "The money moving through internet culture: creators, startups and platforms." },
  { name: "Sports", slug: "sports", color: "#E5484D", order: 9, description: "Courts, pitches, tracks and the fandoms turning sport into spectacle.", seoTitle: "Sports — courts, pitches and fandoms", seoDescription: "Courts, pitches, tracks and the fandoms turning sport into internet-native spectacle." },
];

const TAGS = [
  "AI", "creator economy", "streaming", "gaming", "esports", "fashion", "sneakers", "music",
  "movies", "tv", "celebrity", "pop culture", "startups", "funding", "climate", "social media",
  "virality", "coffee", "interiors", "marathon", "basketball", "fandom", "privacy", "web culture",
  "nightlife", "food", "wellness", "skate",
];

const AUTHORS = [
  { name: "Maya Reyes", email: "maya.reyes@buzzroom.test", position: "Editor-in-Chief", avatar: "author-1.jpg", bio: "Maya has covered internet culture for seven years and still cannot log off. She leads the BUZZROOM newsroom and writes the weekly flagship." },
  { name: "Devon Carter", email: "devon.carter@buzzroom.test", position: "Senior Tech Reporter", avatar: "author-2.jpg", bio: "Devon covers AI, platforms and the gadgets promising to change everything. He owns more keyboards than he admits publicly." },
  { name: "Lena Kowalski", email: "lena.kowalski@buzzroom.test", position: "Culture Editor", avatar: "author-3.jpg", bio: "Lena decodes aesthetics, fashion drops and the micro-communities that decide what is cool three months before you hear about it." },
  { name: "Marco Silva", email: "marco.silva@buzzroom.test", position: "Gaming & Sports Writer", avatar: "author-4.jpg", bio: "Marco grew up on courts and in esports arenas. He writes about the athletes and fandoms turning play into internet native spectacle." },
  { name: "Nico Bright", email: "nico.bright@buzzroom.test", position: "Staff Writer", avatar: "author-5.jpg", bio: "Nico writes about nightlife, streaming wars and whatever the algorithm coughs up next. Previously a meme archivist." },
  { name: "Priya Nair", email: "priya.nair@buzzroom.test", position: "Business Editor", avatar: "author-6.jpg", bio: "Priya tracks the money moving through the creator economy, startup land and the weird new financial products nobody asked for." },
  { name: "Zoe Park", email: "zoe.park@buzzroom.test", position: "Senior Entertainment Writer", avatar: "author-2.jpg", bio: "Zoe covers the streaming wars, award seasons and the fandom moments that break the internet between midnight and 4 a.m." },
  { name: "Ibrahim Diallo", email: "ibrahim.diallo@buzzroom.test", position: "Social Media Editor", avatar: "author-4.jpg", bio: "Ibrahim curates BUZZROOM's social feeds and reports on the platforms themselves. He has never once logged off voluntarily." },
];

// ---------------------------------------------------------------------------
// articles — fictional editorial content (categorySlug maps to v2 categories)
// ---------------------------------------------------------------------------

interface ArticleSeed {
  title: string;
  subtitle: string;
  excerpt: string;
  categorySlug: string;
  authorIndex: number;
  tags: string[];
  image: string;
  imageCaption: string;
  content: string;
  days: number;
  views: number;
  featured?: boolean;
  breaking?: boolean;
}

const ARTICLES: ArticleSeed[] = [
  {
    title: "Inside the 3 A.M. Festival Rave That Rewrote This Summer's Rulebook",
    subtitle: "How a scrappy collective turned an abandoned warehouse district into the loudest signal in music culture.",
    excerpt: "No headline act. No official lineup leak. Just a coordinates drop, 40,000 people and the most staged-genius chaos of the summer.",
    categorySlug: "music",
    authorIndex: 0,
    tags: ["music", "nightlife", "virality"],
    image: "hero-festival.jpg",
    imageCaption: "The crowd at the coordinates drop — fictional demonstration photography.",
    content:
      h2("The drop heard around the feed") +
      p("The coordinates arrived the way all important information arrives in 2026: a plain-text post, no caption, no explanation, posted at 2:47 a.m. on a Tuesday. By 3 a.m., twenty thousand people had saved it. By Friday, the abandoned warehouse district on the city's east side looked like a small city built entirely from LED strips and good intentions.") +
      p("This is the third year the collective known only as ORBIT has staged a festival with no announced lineup. The formula is absurd and airtight: announce nothing, leak everything, let the crowd become the marketing department.") +
      quote("We don't book a lineup. We book a rumor. The rumor does all the work.") +
      h2("A crowd that writes its own mythology") +
      p("Every year produces its own legend. Last year it was the surprise sunrise set that ended with the entire field singing a song that, technically, does not exist on any streaming platform. This year it was the 3 a.m. 'silent thousand' — a thousand attendees who agreed, over a group chat no journalist has ever seen, to go completely quiet for one minute before the bass dropped.") +
      p("The clip has been viewed 90 million times. The collective says the number is wrong, that the real count is higher and nobody can count it properly, which is honestly the most on-brand answer available.") +
      h3("The economics of chaos") +
      ul(
        "Tickets were free; the collective earns from a single merch drop that sold out in 90 seconds.",
        "Security was crowd-managed by volunteer 'wardens' wearing orange armbands.",
        "The city, initially furious, is now reportedly negotiating a permit framework for next year.",
      ) +
      p("What happens next is the interesting part. Three brands are reportedly bidding for naming rights. The collective's entire public statement on the matter: a single orange square. Interpret accordingly.") +
      p("Fictional demonstration article — all names, events and numbers are invented for this demo platform."),
    days: 1,
    views: 48210,
    featured: true,
    breaking: true,
  },
  {
    title: "The AI Model That Writes Your Group Chat Is Making Everyone Paranoid",
    subtitle: "Autocomplete reached the last sacred space online: the friends-only thread. Nobody knows how to feel about it.",
    excerpt: "A new wave of AI assistants can now draft your texts in your own voice. The group chat has opinions.",
    categorySlug: "tech",
    authorIndex: 1,
    tags: ["AI", "social media", "privacy"],
    image: "cover-ai.jpg",
    imageCaption: "Illustration for a fictional AI story — demo content.",
    content:
      h2("Your typing style, cloned") +
      p("Three startups shipped essentially the same product this quarter: an assistant that studies your message history and drafts replies that sound like you — the lowercase, the specific way you say 'lmaooo', the suspicious punctuation habits. The technology is impressive. The reception is not what the pitch decks predicted.") +
      p("Group chats, it turns out, are where people go to be unperformed. The moment an assistant can impersonate you to your closest friends, the value of the space collapses for a lot of users. 'I don't even know if it's really you typing' has become a genuine icebreaker — and a genuine accusation.") +
      quote("The group chat is the last room without a camera. Now the room can talk back.") +
      h2("Adoption vs. ick") +
      p("Usage data shared with BUZZROOM by a fictional analytics firm suggests 30% of users under 24 have tried a 'voice clone' assistant at least once, but fewer than 6% keep it enabled after two weeks. The top cited reason: replies that are 'too me'.") +
      ul(
        "Used most for: scheduling, apologies, and responding to 'can you call?'",
        "Biggest complaint: emotional flatness — the assistant cannot do 3 a.m. sincerity.",
        "Fastest growing feature: a 'typed by a human' badge, drafted by a human, verified by no one.",
      ) +
      h3("Where this goes next") +
      p("Regulators in two countries have opened inquiries into consent for training on private messages. The startups all say the right things about opt-ins. The group chats remain skeptical, sarcastic, and — for now — very human.") +
      p("Fictional demonstration article — companies, data and quotes are invented for this demo platform."),
    days: 2,
    views: 61240,
    featured: true,
  },
  {
    title: "The Sneaker Drop Economy Finally Broke. Here's What Replaced It.",
    subtitle: "After three years of chaos, hype fashion is quietly rebuilding around something healthier: access.",
    excerpt: "Raffles are dead, bots are bored, and the resale premium has collapsed. Inside the reset of hype culture.",
    categorySlug: "culture",
    authorIndex: 2,
    tags: ["fashion", "sneakers", "pop culture"],
    image: "cover-sneakers.jpg",
    imageCaption: "Fictional product photography for a demo article.",
    content:
      h2("The death of the raffle") +
      p("For a decade the sneaker drop ran on scarcity theater: limited pairs, apps crashing, resale premiums of 400%. Then two things happened at once. Brands started making more of everything. And the resale platforms, once the engine of the whole game, started losing money on fees nobody wanted to pay.") +
      p("The result is the quietest revolution in hype fashion history. Premiums are down 70% on last year's biggest silhouettes. The bots that once flipped pairs in 400 milliseconds are now, according to one fictional bot operator BUZZROOM reached, 'basically a hobby'.") +
      quote("We spent ten years teaching people to fight for shoes. Now we have to teach them they're allowed to just buy them.") +
      h2("What replaced the drop") +
      ul(
        "Membership passes: season-long access instead of one-night scrambles.",
        "Studio releases: smaller runs, restocked openly, no countdown timers.",
        "Community drops: loyalty measured in participation, not purchases.",
      ) +
      h3("The culture bonus") +
      p("Something unexpected happened when the scarcity industrial complex cooled down: personal style came back. Street photography this season is noticeably weirder, more colorful, less uniform. The feed is full of outfits that exist to be worn, not flipped.") +
      p("Fictional demonstration article — market data and quotes are invented for this demo platform."),
    days: 3,
    views: 33800,
    featured: true,
  },
  {
    title: "The 200-Person Startup That Out-Streamed the Giants",
    subtitle: "No ads, no algorithm, no autoplay. The streaming service that grew by refusing to grow.",
    excerpt: "A fictional case study in doing the opposite of everything, profitably.",
    categorySlug: "news",
    authorIndex: 5,
    tags: ["startups", "streaming"],
    image: "cover-founder.jpg",
    imageCaption: "Fictional editorial photography — demo content.",
    content:
      h2("Doing less, deliberately") +
      p("While the big platforms spent the quarter announcing AI hosts and mid-roll ads, a 200-person company called Quietframe did the opposite: no ads, no autoplay, no algorithmic feed. Just a catalog, a search bar, and a monthly email that says what's new.") +
      p("The numbers are fictional but instructive. Subscriptions grew 40% year over year. Churn is half the industry average. Support tickets are famously friendly — the most common one is 'thank you'.") +
      quote("Every feature you refuse to build is a support ticket you never have to answer.") +
      h2("The profitable boring middle") +
      p("Quietframe's playbook is a masterclass in the unsexy:") +
      ul(
        "A single price tier. No family plan fights, no upgrade ladders.",
        "Licensing deals for deep catalogs instead of expensive exclusives.",
        "Engineering headcount fixed at 30% of total — the rest goes to curation and support.",
      ) +
      h3("The lesson for startup land") +
      p("The pitch-deck version of growth says add features, add ads, add AI. The Quietframe version says find the 200,000 people who hate being marketed to and build them a quiet room. Both strategies can work. Only one of them sleeps well.") +
      p("Fictional demonstration article — the company and figures are invented for this demo platform."),
    days: 4,
    views: 28950,
  },
  {
    title: "Esports' New Arena Sellout Proves the Crowd IS the Content",
    subtitle: "40,000 tickets in 11 minutes for a league most TV networks still can't pronounce.",
    excerpt: "The fandom flywheel, explained through a fictional championship weekend.",
    categorySlug: "gaming",
    authorIndex: 3,
    tags: ["esports", "gaming", "fandom"],
    image: "cover-gaming.jpg",
    imageCaption: "Fictional esports arena photography — demo content.",
    content:
      h2("Eleven minutes") +
      p("The fictional Vortex League announced its championship weekend in a 42-second video with no players in it — just the arena, the trophy, and a countdown. Tickets went in eleven minutes. Secondary prices went vertical. TV networks that once dismissed competitive gaming called their sports desks.") +
      p("What the video understood, and what traditional broadcast still misses, is that the crowd is not the audience. The crowd is the product. Every chant, every sign, every coordinated light-stick ocean is content that fans make for other fans.") +
      quote("We don't sell tickets to watch a match. We sell tickets to be watched watching.") +
      h2("The flywheel, itemized") +
      ul(
        "Fan sections synchronized by QR codes control the arena lighting.",
        "Player walk-outs are shot exclusively from inside the crowd, by crowd members.",
        "The league's fastest-growing channel is not its own — it's a fan-run meme account.",
      ) +
      h3("What the leagues are copying") +
      p("Three traditional sports leagues have reportedly hired 'fandom experience' leads this year, a job title that did not exist five years ago. The esports world's response, per usual: 'welcome, we've been here.'") +
      p("Fictional demonstration article — league, figures and quotes are invented for this demo platform."),
    days: 5,
    views: 25400,
  },
  {
    title: "The Great Studio Downsizing Ended in an Unexpected Place: Better Movies",
    subtitle: "Fewer films, bigger swings, healthier audiences — the fictional numbers behind the reset.",
    excerpt: "How the streaming correction accidentally fixed the theatrical mid-budget film.",
    categorySlug: "entertainment",
    authorIndex: 4,
    tags: ["streaming", "movies", "tv"],
    image: "cover-cinema.jpg",
    imageCaption: "Fictional cinema photography — demo content.",
    content:
      h2("The correction nobody wanted produced the slate everyone needed") +
      p("Three years of budget cuts and merged studios were supposed to kill original filmmaking. Instead, a strange thing happened: with less money to spread around, studios stopped making twelve forgettable films and started making four confident ones.") +
      p("Fictional box office data tells the story: mid-budget originals are up 22% in attendance, franchise fatigue is officially measurable, and audiences under 25 — the demographic everyone gave up on — are showing up in numbers that would have seemed impossible in the streaming-only era.") +
      quote("Scarcity didn't kill the movies. It reminded studios that a movie is a decision, not a slot.") +
      h2("Three structural changes that did it") +
      ul(
        "Fewer, bigger bets: marketing budgets now concentrate on films people actually want to discuss.",
        "The 100-day window is back — piracy dropped when availability anxiety returned.",
        "Directors got final cuts again on mid-budget projects. Audiences noticed.",
      ) +
      p("Fictional demonstration article — studios, films and figures are invented for this demo platform."),
    days: 6,
    views: 22100,
  },
  {
    title: "Marathon Season Went Viral and City Streets Were Never Ready",
    subtitle: "Record applications, unexpected fashion moments, and the run clubs eating the weekend.",
    excerpt: "Inside the running boom that turned 26.2 miles into a social network.",
    categorySlug: "lifestyle",
    authorIndex: 3,
    tags: ["marathon", "wellness"],
    image: "cover-running.jpg",
    imageCaption: "Fictional race-day photography — demo content.",
    content:
      h2("From solo suffering to group chat sport") +
      p("Running used to be the most private sport: headphones in, nobody watching. This season's fictional numbers say otherwise — city marathon applications are up 60% over three years, run clubs have waiting lists, and the start corral has become a genuine fashion show.") +
      p("The engine is social. A long run is now something you train for with 40 friends, post about in a dedicated channel, and color-coordinate for. The finish line photo is the new profile picture.") +
      quote("Nobody joins a run club to run. They join to belong, and then they accidentally run a marathon.") +
      h2("What cities are learning") +
      ul(
        "Race weekends are now tourism events: hotels sell out months ahead.",
        "Spectator culture exploded — cheer stations are coordinated, costumed, and loud.",
        "The gear industry pivoted from performance to identity: singlets as self-expression.",
      ) +
      h3("The hangover question") +
      p("Every boom asks the same question: what happens when the trend cools? The run clubs say the answer is already built in — the friendships outlast the training plans.") +
      p("Fictional demonstration article — races, figures and clubs are invented for this demo platform."),
    days: 7,
    views: 19800,
  },
  {
    title: "The Creator Studio Arms Race Is Over. The Kitchen Studio Won.",
    subtitle: "The most-watched production facility of the year is a converted apartment with one ring light.",
    excerpt: "A fictional economics lesson in why small, weird and cheap beat big, polished and expensive.",
    categorySlug: "news",
    authorIndex: 5,
    tags: ["creator economy", "social media"],
    image: "cover-creator.jpg",
    imageCaption: "Fictional creator-studio photography — demo content.",
    content:
      h2("The polish premium collapsed") +
      p("For years the advice was upgrade: better cameras, bigger studios, multi-cam rigs. This year's fictional platform data shows the opposite winning — the fastest-growing channels are shot in kitchens, bedrooms and cars, with visible cables and honest lighting.") +
      p("Audience research keeps finding the same reason: polish now reads as advertising. Authenticity reads as friendship. And friendship is where the watch time lives.") +
      quote("The ring light is the new studio backlot, and it costs 39 bucks.") +
      h2("The economics, honestly") +
      ul(
        "Median production cost of top-100 fictional creator uploads: $140.",
        "Median studio production for equivalent reach: $9,000.",
        "Retention is 2.3x higher on 'single take' formats vs. edited promos.",
      ) +
      h3("The brands noticed") +
      p("Marketing budgets are quietly migrating from 'campaign shoots' to 'creator days' — one afternoon, one apartment, twelve months of content. The agencies that adapt fastest are the ones willing to show up with one camera and no script.") +
      p("Fictional demonstration article — creators, data and figures are invented for this demo platform."),
    days: 8,
    views: 18300,
  },
  {
    title: "Record Shop Culture Made The Strangest Comeback In Retail",
    subtitle: "Listening parties, crate culture and a generation buying physical music on purpose.",
    excerpt: "Vinyl outsold CDs for a fictional seventh straight year, and the shops are becoming venues.",
    categorySlug: "music",
    authorIndex: 2,
    tags: ["music"],
    image: "cover-vinyl.jpg",
    imageCaption: "Fictional record-shop photography — demo content.",
    content:
      h2("Buying music you can't skip") +
      p("The most counterintuitive retail trend of the decade is now an institution: record shops, after decades of obituaries, are expanding. The fictional industry data says vinyl outsold CDs again, and the real story is where it's selling — listening bars, cafés with crate walls, bookstores with a turntable corner.") +
      p("The buyer is 21, owns a streaming subscription, and buys records they've already heard. The purchase isn't access. It's membership.") +
      quote("You can't scroll a record. That's the entire product.") +
      h2("The listening party economy") +
      ul(
        "Shops host weekly listening sessions for new pressings — attendance doubles as marketing.",
        "Local pressing plants have 6-week backlogs.",
        "The 'crate dig' is now a documented date format.",
      ) +
      p("Fictional demonstration article — shops, figures and events are invented for this demo platform."),
    days: 9,
    views: 16400,
  },
  {
    title: "The Climate March Generation Isn't Waiting for Permission",
    subtitle: "A fictional field report from the largest youth climate mobilization of the year.",
    excerpt: "Handmade signs, coordinated hashtags, and a movement that treats attention as infrastructure.",
    categorySlug: "news",
    authorIndex: 0,
    tags: ["climate", "web culture"],
    image: "cover-march.jpg",
    imageCaption: "Fictional demonstration photography of a climate march.",
    content:
      h2("The mobilization") +
      p("On a warm fictional Saturday, 200,000 people filled the city's main avenue. The average age was 19. The signs were handmade, funny, furious and fluent in internet. The organizing happened in group chats and spreadsheets; the scale happened because attention compounds.") +
      p("Organizers describe the strategy plainly: every march is designed to produce imagery that travels further than the march itself.") +
      quote("We plan the march for the streets and the media for the feed. Both matter. We stopped pretending otherwise.") +
      h2("What's different this cycle") +
      ul(
        "Demand specificity: asks are numbered, costed and posted publicly.",
        "Counter-event literacy: organizers brief press on manufactured counter-narratives.",
        "Aftercare: volunteer debriefs and mental health support are standard planning items.",
      ) +
      h3("The response") +
      p("Two fictional city councils announced climate action timetables within the week. Organizers filed the win under 'start', not 'finish'.") +
      p("Fictional demonstration article — events, organizations and figures are invented for this demo platform."),
    days: 10,
    views: 21000,
    breaking: true,
  },
  {
    title: "The 15-Minute City Theory Meets Skate Culture",
    subtitle: "Why the best urban planning idea of the decade got adopted by skateboarders first.",
    excerpt: "A love letter to plazas, ledges and the public space revolution.",
    categorySlug: "culture",
    authorIndex: 2,
    tags: ["skate", "web culture"],
    image: "cover-skate.jpg",
    imageCaption: "Fictional skatepark photography — demo content.",
    content:
      h2("Skaters found the 15-minute city first") +
      p("Urban planners spent a decade theorizing walkable neighborhoods. Skateboarders just lived them. The plaza is the original mixed-use space: part playground, part amphitheater, part public living room — and the community that maintains it is often the community that skates it.") +
      p("Fictional municipal data shows cities that built skate plazas saw evening foot traffic rise 18% within two years, along with measurable drops in late-night noise complaints nearby.") +
      quote("A good ledge is cheaper than a good park and gets used twice as much.") +
      h2("The design principles skaters taught planners") +
      ul(
        "No fences: visibility and access reduce misuse.",
        "Lights at skate height, not street height.",
        "Surfaces matter more than sculpture.",
      ) +
      p("Fictional demonstration article — cities, data and quotes are invented for this demo platform."),
    days: 11,
    views: 12900,
  },
  {
    title: "Apartment Plants Reached Peak. The Jungle Aesthetic Got an Update.",
    subtitle: "The new interior mood is fewer plants, more light — and a serious return to color.",
    excerpt: "Inside the post-minimal interior shift, according to fictional design editors.",
    categorySlug: "lifestyle",
    authorIndex: 4,
    tags: ["interiors", "wellness"],
    image: "cover-interior.jpg",
    imageCaption: "Fictional interior photography — demo content.",
    content:
      h2("From jungle to gallery") +
      p("The 40-plant apartment was a phase, and a good one. The new fictional interior mood is quieter: fewer, bigger plants; more sunlight; and the confident return of color that isn't beige, greige or 'warm white'.") +
      p("Design editors point to three forces: post-pandemic de-cluttering, the rise of the 'one perfect chair' budget philosophy, and a generation tired of maintaining botanical rescue projects.") +
      quote("Your apartment should charge you, not give you chores.") +
      h2("The 2026 palette") +
      ul(
        "Warm paper whites instead of stark whites.",
        "One saturated statement color per room — cobalt is leading.",
        "Natural textures: rattan is out, chunky wood is in.",
      ) +
      p("Fictional demonstration article — trends, designers and data are invented for this demo platform."),
    days: 12,
    views: 11200,
  },
  {
    title: "The Specialty Coffee Wars Are Now About Ice",
    subtitle: "Espresso was the battlefield. The new fight is frozen — and it's genuinely interesting.",
    excerpt: "A fictional report from the front lines of cold extraction science.",
    categorySlug: "lifestyle",
    authorIndex: 4,
    tags: ["coffee", "food"],
    image: "cover-coffee.jpg",
    imageCaption: "Fictional café photography — demo content.",
    content:
      h2("The cold problem") +
      p("Hot coffee is a solved problem; cold coffee is a science project. Ice melts, diluting extraction; alternative milks curdle; aroma collapses at low temperatures. This year's fictional café census shows the menu going technical: flash-frozen concentrates, clarity distillates, and ice made from coffee itself.") +
      quote("We stopped fighting dilution and started designing around it.") +
      h2("Three drinks defining the season") +
      ul(
        "The Coffee Ice Tonic: espresso cubes, tonic, citrus oil — zero dilution by design.",
        "The Clear Cold Brew: distilled to clarity, served over frozen fruit.",
        "The Hot-Cold Flip: served dual-temperature, split down the cup.",
      ) +
      p("Fictional demonstration article — cafés, drinks and data are invented for this demo platform."),
    days: 13,
    views: 9800,
  },
  {
    title: "Night Basketball Under Floodlights Is the City's Best Free Show",
    subtitle: "The midnight court scene, where the game is fast and the community is faster.",
    excerpt: "A fictional night at the courts that never sleep.",
    categorySlug: "entertainment",
    authorIndex: 3,
    tags: ["basketball", "pop culture"],
    image: "cover-basketball.jpg",
    imageCaption: "Fictional night-court photography — demo content.",
    content:
      h2("The ten o'clock game") +
      p("When the rec leagues go home, the real season starts. The midnight court has its own rules, its own refs-by-consensus, and its own broadcast: a phone on a tripod, streaming to an audience that argues in the comments like it's courtside.") +
      p("Fictional parks department data says floodlit courts have become the most-used public facilities per square meter in three of the five boroughs surveyed.") +
      quote("Nobody checks a stat sheet here. Your reputation is your stat sheet.") +
      h2("Court culture, itemized") +
      ul(
        "Winner stays, loser waits — the economy of the run.",
        "One ball, no exceptions.",
        "The best pass of the night gets named. The names stick for years.",
      ) +
      p("Fictional demonstration article — courts, players and figures are invented for this demo platform."),
    days: 14,
    views: 8700,
  },
  {
    title: "The Server Farm Next Door: When Cloud Infrastructure Moved to Town",
    subtitle: "Communities are negotiating directly with data centers. A fictional look at the deals.",
    excerpt: "Heat reuse, tax deals and the neighborhood tech boom nobody predicted.",
    categorySlug: "tech",
    authorIndex: 1,
    tags: ["AI", "privacy"],
    image: "cover-servers.jpg",
    imageCaption: "Fictional data-center photography — demo content.",
    content:
      h2("The neighbor nobody could name") +
      p("For years data centers arrived quietly on industrial edges. Now they're moving into town, and neighbors are negotiating. Fictional municipal records show a new pattern: heat reuse agreements that warm public pools, direct-hire training programs, and power contracts that guarantee local pricing floors.") +
      p("The AI boom put pressure on compute capacity; the new twist is that communities finally have leverage — because capacity is scarce everywhere.") +
      quote("They need power, water and goodwill. We have two of the three and we know how to negotiate.") +
      h2("What the deals look like") +
      ul(
        "District heating hookups funded by the operator.",
        "Local-first hiring quotas with apprenticeship pipelines.",
        "Noise and water audits published quarterly.",
      ) +
      p("Fictional demonstration article — cities, deals and figures are invented for this demo platform."),
    days: 15,
    views: 14200,
  },
  {
    title: "Your Code Editor Is Getting Opinions: AI Reviewers Land in CI",
    subtitle: "The merge request now gets two reviews: one human, one extremely literal machine.",
    excerpt: "A fictional look at automated code review culture.",
    categorySlug: "tech",
    authorIndex: 1,
    tags: ["AI"],
    image: "cover-code.jpg",
    imageCaption: "Fictional developer photography — demo content.",
    content:
      h2("The third reviewer in every thread") +
      p("AI code reviewers graduated from toys to infrastructure this quarter. Fictional engineering surveys suggest 40% of mid-size teams now run automated first-pass reviews: style, dead code, missing tests, and the occasional philosophical complaint about your naming.") +
      p("The consensus among engineers is surprisingly calm: the machine catches the boring 60%, humans get to argue about the interesting 40%.") +
      quote("The bot doesn't have seniority, but it does have receipts.") +
      h2("The etiquette, still forming") +
      ul(
        "Label bot comments as non-blocking, or watch your merge latency double.",
        "Never let the bot have the final word on architecture.",
        "Do thank it. The logs are read by humans.",
      ) +
      p("Fictional demonstration article — tools, surveys and figures are invented for this demo platform."),
    days: 16,
    views: 13100,
  },
  {
    title: "The Night Skyline Is the New Logo: Cities Brand Themselves at Dusk",
    subtitle: "Tourism boards discovered the golden-hour skyline and the internet did the rest.",
    excerpt: "A fictional analysis of city marketing in the vertical-video era.",
    categorySlug: "news",
    authorIndex: 0,
    tags: ["virality", "social media"],
    image: "cover-city.jpg",
    imageCaption: "Fictional skyline photography — demo content.",
    content:
      h2("The 6:47 p.m. economy") +
      p("Tourism boards now plan around light. Fictional campaign data shows skyline-at-dusk clips outperform every other format by 3x, and cities are responding: observation decks extend hours, riverbanks get seating, and the 'photo ledge' is official infrastructure.") +
      p("The rule is simple: nobody buys a flight from a brochure anymore. They buy it from a ten-second clip of a city pretending not to try.") +
      quote("We used to market attractions. Now we market light.") +
      h2("What cities are building") +
      ul(
        "Golden-hour viewing platforms with charging rails.",
        "Dusk-hour public transit timed to the light.",
        "Official 'no filter needed' camera points.",
      ) +
      p("Fictional demonstration article — cities, campaigns and figures are invented for this demo platform."),
    days: 17,
    views: 10100,
  },
  {
    title: "The Office Came Back Wrong, So Companies Are Fixing the Floor Plan",
    subtitle: "Mandatory days produced empty desks. A fictional look at what's working now.",
    excerpt: "Purpose-based attendance beats day-based mandates, say the fictional workplace surveys.",
    categorySlug: "news",
    authorIndex: 5,
    tags: ["startups"],
    image: "cover-office.jpg",
    imageCaption: "Fictional workplace photography — demo content.",
    content:
      h2("The empty Tuesday problem") +
      p("Mandated office days produced the strangest sight in corporate history: full buildings, empty floors. Everyone commutes, everyone books a desk, everyone does video calls from a phone booth. The office became a very expensive place to be alone.") +
      p("The fictional companies fixing it share one insight: attendance should follow purpose. Anchor days are built around work that genuinely benefits from bodies in a room — planning, critique, onboarding, celebration.") +
      quote("We stopped asking when people come in and started asking what the office is for.") +
      h2("What changed on the floor") +
      ul(
        "Desks shrank; project rooms grew.",
        "Food moved to the center of the office, literally.",
        "Hybrid meetings got a 'one screen per room' rule.",
      ) +
      p("Fictional demonstration article — companies, surveys and figures are invented for this demo platform."),
    days: 18,
    views: 7600,
  },
  {
    title: "The Vintage Camera Renaissance Has a Darkroom Problem",
    subtitle: "Film photography's comeback hit a wall: there aren't enough labs. A fictional report.",
    excerpt: "Waiting lists, chemistry shortages and the improbable rebirth of the print.",
    categorySlug: "culture",
    authorIndex: 2,
    tags: ["web culture", "pop culture"],
    image: "cover-nightcity.jpg",
    imageCaption: "Fictional night photography — demo content.",
    content:
      h2("Demand first, chemistry second") +
      p("Film sales have grown for a fictional eighth straight year, driven by photographers who weren't alive when film was standard. The bottleneck isn't cameras — it's labs. Color chemistry is scarce, skilled printers are retiring, and the waiting list at the last reliable lab in this fictional city is nine weeks.") +
      quote("Everyone wants the grain. Nobody anticipated the chemistry homework.") +
      h2("The homemade answer") +
      ul(
        "Community darkrooms in art spaces are booked solid.",
        "DIY C-41 kits are selling out monthly.",
        "A new generation is learning the scanners, not just the cameras.",
      ) +
      h3("The lab of the future") +
      p("Fictional labs are adapting with hybrid models: mail-in development with same-week scans, community darkroom memberships, and workshops where the retired masters teach the newcomers. The nine-week waiting list, lab owners note, is itself a form of marketing.") +
      p("The most encouraging signal: half of the new customers are under 22, and they arrive with questions the industry hasn't heard in thirty years — about push processing, about halation, about why anyone would shoot at night on purpose.") +
      p("Fictional demonstration article — labs, figures and quotes are invented for this demo platform."),
    days: 19,
    views: 6400,
  },
  {
    title: "The Sneaker Collab With a Bakery Made More Sense Than You Think",
    subtitle: "Limited, local, delicious: a fictional case study in hype done with taste.",
    excerpt: "Why the crossover drop worked, in three numbers.",
    categorySlug: "culture",
    authorIndex: 2,
    tags: ["sneakers", "fashion"],
    image: "cover-sneakers2.jpg",
    imageCaption: "Fictional product photography — demo content.",
    content:
      h2("The drop") +
      p("A fictional footwear label partnered with a neighborhood bakery for a 'croissant tan' colorway. 300 pairs, sold in person, one weekend, with pastry. No bots could enter because the entry requirement was showing up before 8 a.m. to a queue that smelled like butter.") +
      quote("We didn't make a viral moment. We made a Saturday people wanted to attend.") +
      h2("Three numbers that explain it") +
      ul(
        "300 pairs, 0 resale listings — buyers wore them.",
        "The bakery's weekend revenue tripled.",
        "The label's mailing list grew 5x, mostly locals.",
      ) +
      h3("The playbook, repeated") +
      p("Since the first drop, two more fictional neighborhood businesses ran crossovers — a record shop and a ramen bar — and both sold out with zero paid promotion. The formula is now a case study in fictional marketing schools: partner where you live, price it accessibly, and give people a reason to show up before the internet does.") +
      p("The resale lesson is the important one: when buyers are also wearers, the product escapes the secondary market entirely. The bakery, for the record, still sells out of croissants every Saturday.") +
      p("Fictional demonstration article — brands and figures are invented for this demo platform."),
    days: 20,
    views: 5900,
  },
  {
    title: "Streaming's Music Discovery Problem Was Solved by a Group Chat",
    subtitle: "The fictional playlist app that grew by being deliberately unscalable.",
    excerpt: "Small, social, and weirdly effective.",
    categorySlug: "music",
    authorIndex: 4,
    tags: ["music", "streaming"],
    image: "cover-crowd.jpg",
    imageCaption: "Fictional crowd photography — demo content.",
    content:
      h2("Playlists are a team sport now") +
      p("The fictional app Mixedlist does one thing: lets your group chat build playlists together, with vetoes, debates and a weekly democracy round. Growth came entirely from screenshots — the product spreads by being seen, not by being marketed.") +
      quote("Discovery isn't an algorithm problem. It's a trust problem with friends attached.") +
      h2("Why it works") +
      ul(
        "Shared playlists have 4x the listen-through of algorithmic ones.",
        "The veto mechanic is the killer feature — negative space as curation.",
        "No feed. No autoplay. Music ends, conversation starts.",
      ) +
      h3("The weekly democracy") +
      p("Every Sunday, the fictional app hosts a veto round: each member can remove one song, with or without a reason. The removals are public. The debates are legendary. The playlist that survives is, by definition, one everyone can live with — a rare artifact in 2026.") +
      p("Growth, the founders note, is entirely screenshots. The product spreads by being seen in group chats, which is also where it lives. There is no discover feed. There never will be.") +
      p("Fictional demonstration article — the app and figures are invented for this demo platform."),
    days: 21,
    views: 5200,
  },
  {
    title: "The City That Solved Rush Hour With a Timetable",
    subtitle: "A fictional transit experiment: 90 seconds of courage, 20 minutes saved.",
    excerpt: "Headway management, the least glamorous transit innovation, quietly works.",
    categorySlug: "news",
    authorIndex: 0,
    tags: ["web culture"],
    image: "cover-court.jpg",
    imageCaption: "Fictional transit-adjacent photography — demo content.",
    content:
      h2("The boring fix") +
      p("No new lines, no new trains. This fictional city's transit agency simply enforced headways: trains arrive at fixed intervals, and the timetable is treated as a contract. Ridership rose 14% in a year. The magic, it turns out, was predictability.") +
      quote("People don't fear a slow train. They fear an unknown one.") +
      h2("What changed") +
      ul(
        "Timetables published to the minute, with live adherence scores.",
        "Drivers' breaks scheduled into the headway, not stolen from it.",
        "Bus and rail transfers timed to 90 seconds at five hubs.",
      ) +
      h3("The riders' verdict") +
      p("Fictional commuter surveys capture the shift in one word: calm. Riders plan arrivals to the minute instead of padding journeys with anxiety buffers. The agency's hotline calls dropped by a third — not because problems vanished, but because predictability killed the questions.") +
      p("Transit nerds from four fictional cities have visited to copy the system. The agency's gift to them: the timetable template, free, with the note 'the clock is the infrastructure'.") +
      p("Fictional demonstration article — the city, agency and figures are invented for this demo platform."),
    days: 22,
    views: 4800,
  },
  {
    title: "The Wellness Industry Discovered Rest. Investors Remain Confused.",
    subtitle: "Sleep retreats, boredom clubs and the economics of doing nothing — fictionalized.",
    excerpt: "The fastest-growing self-care product is the absence of product.",
    categorySlug: "lifestyle",
    authorIndex: 4,
    tags: ["wellness"],
    image: "cover-apartment.jpg",
    imageCaption: "Fictional calm interior photography — demo content.",
    content:
      h2("Selling stillness") +
      p("The newest fictional wellness categories share a shape: they remove instead of add. Boredom clubs charge for two hours of no phones. Sleep retreats audit your evening. 'Do nothing' dinners serve one course and a long silence.") +
      p("The irony is not lost on anyone. The industry that monetized optimization is now monetizing its absence — and the demand is real.") +
      quote("We trained people to optimize their rest. Then they asked us to help them stop.") +
      h2("The market, itemized") +
      ul(
        "Offline-first venues grew 3x in two fictional years.",
        "'Analog nights' outsell karaoke in ten cities.",
        "The best retention comes from communities, not apps.",
      ) +
      p("Fictional demonstration article — ventures and figures are invented for this demo platform."),
    days: 23,
    views: 4100,
  },
  {
    title: "The Court That Doubles as a Concert Venue",
    subtitle: "Multi-use sports architecture, explained through a fictional weekend.",
    excerpt: "Basketball by night, live shows by weekend, community by design.",
    categorySlug: "entertainment",
    authorIndex: 3,
    tags: ["basketball", "music"],
    image: "cover-court.jpg",
    imageCaption: "Fictional multi-use venue photography — demo content.",
    content:
      h2("Design for the double life") +
      p("The fictional Eastside pavilion hosts 60 pickup games and 12 concerts a month. The trick is architectural humility: good acoustics, durable floors, lighting that works for both a jump shot and a synth wave, and storage that respects both communities' equipment.") +
      quote("Shared venues fail when one community feels like a guest. Ours share a group chat.") +
      h2("The scheduling philosophy") +
      ul(
        "Sports get nights, culture gets weekends, both get maintenance days.",
        "Revenue is pooled and published — transparency keeps the peace.",
        "The youth league gets first refusal on finals weekends.",
      ) +
      h3("One floor, two communities") +
      p("The shared group chat resolved what committees couldn't: coaches post practice schedules, promoters post load-in times, and both flag conflicts before they happen. The pavilion's calendar is public. The setup crew is shared. The results — fewer double-bookings, faster turnover — are now studied by two fictional city councils.") +
      p("Fictional demonstration article — venues and figures are invented for this demo platform."),
    days: 24,
    views: 3600,
  },
  {
    title: "How a Meme About Meeting Notes Became a $4M SaaS",
    subtitle: "A fictional origin story of the internet's favorite joke-turned-product.",
    excerpt: "From shitpost to cash flow in eleven months.",
    categorySlug: "tech",
    authorIndex: 5,
    tags: ["startups", "web culture"],
    image: "cover-womanwork.jpg",
    imageCaption: "Fictional workplace photography — demo content.",
    content:
      h2("The shitpost with a signup link") +
      p("It started as a fictional meme: 'meeting notes nobody reads, now with AI.' The joke had a landing page. The landing page had a waitlist. The waitlist had 40,000 people who recognized their own pain with unusual accuracy.") +
      p("Eleven months later, the fictional product — which summarizes meetings into actually-readable one-pagers — is at $4M ARR with two founders and no sales team. Growth is entirely screenshots and spite.") +
      quote("Every viral B2B product is a joke about a meeting that wasted your life.") +
      h2("Lessons from the weird funnel") +
      ul(
        "The meme was the market research — 200k likes validated the pain instantly.",
        "They shipped the joke first, the product second.",
        "Pricing is honest: per seat, no annual lock-in, cancel in two clicks.",
      ) +
      p("Fictional demonstration article — the company, product and figures are invented for this demo platform."),
    days: 25,
    views: 6800,
  },
  // ---- v2 additions ----
  {
    title: "The Lightstick Economy: How Fandom Merch Became Infrastructure",
    subtitle: "Bluetooth-synced lightsticks, fan-run light shows and a fictional $2B accessory market.",
    excerpt: "Inside the gear that turns an arena into a single breathing organism.",
    categorySlug: "music",
    authorIndex: 2,
    tags: ["music", "fandom", "celebrity"],
    image: "cover-crowd.jpg",
    imageCaption: "Fictional arena photography — demo content.",
    content:
      h2("The ocean has firmware now") +
      p("Modern fandom lightsticks are computers: Bluetooth-synced to a show control system, color-coordinated per song, and — at the biggest fictional tours — responsive to the bass line. The accessory market around them is estimated, fictional-ly, at two billion dollars.") +
      p("The lightstick is not merch. It is a ticket to participate in the show's lighting design.") +
      quote("Your lightstick is your seat's voice. The show hears all of them.") +
      h2("The secondary market nobody planned") +
      ul(
        "Limited-edition lightsticks resell above face value for years.",
        "Fan-makers sell skins, straps and 'concert proof' cases.",
        "Counterfeit sticks that sync incorrectly are a genuine scalpers' product.",
      ) +
      p("Fictional demonstration article — artists, markets and figures are invented for this demo platform."),
    days: 2,
    views: 15700,
  },
  {
    title: "The Algorithm Is the New A&R: How Labels Scout From Sound Data",
    subtitle: "Skip rates, duets and 3 a.m. saves — a fictional look at music's new talent pipeline.",
    excerpt: "The demo tape died. The dashboard replaced it.",
    categorySlug: "music",
    authorIndex: 0,
    tags: ["music", "social media"],
    image: "event-headphones.jpg",
    imageCaption: "Fictional listening photography — demo content.",
    content:
      h2("Scouting by spreadsheet") +
      p("At three fictional record labels, talent scouts no longer open their inbox first. They open a dashboard: skip-rate curves, duet velocity, save-to-playlist conversion, and the most telling signal of all — plays between 2 and 4 a.m., when listeners choose music on purpose.") +
      p("The pipeline is data-first, but the decision is stubbornly human. Executives describe the final step the same way: 'we play it in a room with ten strangers and watch their faces.'") +
      quote("The data finds the spark. Humans still have to hear the fire.") +
      h2("What the dashboard rewards") +
      ul(
        "Completion rate over view count — 60 seconds fully heard beats 10 million skipped.",
        "Derivative content: sounds that generate other sounds.",
        "Slow burns over spikes: charts that grow for 8 weeks, not 8 hours.",
      ) +
      p("Fictional demonstration article — labels, tools and figures are invented for this demo platform."),
    days: 3,
    views: 12200,
  },
  {
    title: "The Rewatch Economy: Why Comfort TV Beat the Prestige Boom",
    subtitle: "The most valuable show of the year aired fifteen years ago. A fictional analysis.",
    excerpt: "Sitcom reruns are the new primetime, and the numbers are absurd.",
    categorySlug: "entertainment",
    authorIndex: 4,
    tags: ["streaming", "tv", "pop culture"],
    image: "cover-cinema.jpg",
    imageCaption: "Fictional living-room viewing photography — demo content.",
    content:
      h2("The warm blanket metric") +
      p("Streaming platforms discovered their most-watched title of the year was a fifteen-year-old sitcom. The fictional internal metric is called 'warm blanket hours': watch time that functions like a weighted blanket, played during dinners, laundry and bad Tuesdays.") +
      p("Comfort TV doesn't trend. It never stops. And it costs almost nothing to keep on the shelf.") +
      quote("New shows win the conversation. Old shows win the kitchen.") +
      h2("Why the rewatch wins") +
      ul(
        "Zero discovery cost — you already know episode 12.",
        "Background-able: dialogue survives distraction.",
        "Comfort compounds: rewatch count is the real loyalty metric.",
      ) +
      h3("The acquisition spree") +
      p("Three fictional platforms are bidding for classic-sitcom streaming rights at prices that would have been unthinkable in 2020. The lesson: libraries are the new blockbusters.") +
      p("Fictional demonstration article — shows, platforms and figures are invented for this demo platform."),
    days: 4,
    views: 14600,
  },
  {
    title: "From Fan-Fiction to Greenlight: The Pipeline Hollywood Finally Admits To",
    subtitle: "Studios are optioning works that started as comment-section lore. A fictional investigation.",
    excerpt: "The readers were the development executives all along.",
    categorySlug: "entertainment",
    authorIndex: 0,
    tags: ["fandom", "movies", "celebrity"],
    image: "micro-camera.jpg",
    imageCaption: "Fictional fan-creator photography — demo content.",
    content:
      h2("The comment section is a writers' room") +
      p("The most reliable development signal in fictional Hollywood right now is not a pitch meeting. It's a 40,000-word work of fan-fiction with 200,000 readers and a comment section that argues about character motivation with the intensity of a court trial.") +
      p("Two studios this year optioned fictional web serials outright. The authors, all under 24, now have agents, writers' rooms and — the real badge — group chats with showrunners.") +
      quote("The audience already workshopped it for free. We just had to listen.") +
      h2("Why the pipeline works") +
      ul(
        "Pre-validated: the readership is a guaranteed opening-weekend core.",
        "Pre-debugged: unpopular plotlines were voted out years ago.",
        "Pre-marketed: every reader is a distribution node.",
      ) +
      h3("The catch") +
      p("Fan communities can smell a cash-in instantly. The studios that succeed treat the original authors as showrunners, not licenses.") +
      p("Fictional demonstration article — studios, works and figures are invented for this demo platform."),
    days: 5,
    views: 13800,
  },
  {
    title: "The Gaming Café Comeback Nobody Saw Coming",
    subtitle: "RGB-drenched lounges are selling out evening slots. A fictional report on the third place revival.",
    excerpt: "Why Gen Z is leaving the solo setup to lose matches together in public.",
    categorySlug: "gaming",
    authorIndex: 3,
    tags: ["gaming", "nightlife"],
    image: "micro-arcade.jpg",
    imageCaption: "Fictional gaming lounge photography — demo content.",
    content:
      h2("Log you can hear") +
      p("The fictional numbers are disorienting: gaming café bookings up 140% in eighteen months, evening slots sold out by Wednesday, weekend tournaments with more spectators than players. The generation with the best home setups is paying to sit in someone else's chair.") +
      p("The reason is not the hardware. It's the volume of the crowd when something insane happens on the big screen.") +
      quote("You can't hear 40 people lose their minds over your clutch through a Discord call.") +
      h2("What the new cafés get right") +
      ul(
        "The big screen shows ONE match, chosen by vote — event television logic.",
        "Food that doesn't ruin keyboards.",
        "Solo-friendly seating: come alone, leave in a lobby.",
      ) +
      p("Fictional demonstration article — venues, figures and quotes are invented for this demo platform."),
    days: 6,
    views: 11500,
  },
  // ---- v3 expansion — filling the required category counts ----
  {
    title: "The Creator Pension: Influencers Are Finally Saving for Retirement",
    subtitle: "Fictional fintechs are building retirement products for people whose income is a monthly vibe.",
    excerpt: "When your salary is brand deals, saving for the future takes a new kind of app.",
    categorySlug: "business",
    authorIndex: 5,
    tags: ["creator economy", "funding"],
    image: "cover-savings.jpg",
    imageCaption: "Fictional fintech photography — demo content.",
    content:
      h2("The income that doesn't save itself") +
      p("For creators, income arrives like weather: brand deals, ad revenue, tips, all in bursts. Traditional retirement products assume a salary. A new wave of fictional fintech startups is building the missing layer — automatic stashing from every payout.") +
      quote("Influencers are small business owners who forgot to hire an accountant.") +
      h2("What the products look like") +
      ul(
        "Round-ups: every brand payment is skimmed by 5% before it reaches the wallet.",
        "Sponsor escrow: deals are held until deliverables land, taxes pre-split.",
        "Fee shields: agents' cuts are logged and receipted automatically.",
      ) +
      h3("Why now") +
      p("The first creator generation is turning 35. Fictional surveys say 61% have no retirement plan and no idea how to start one. The fintechs do. The best product, according to early users, is the one that requires the fewest feelings about money.") +
      p("Fictional demonstration article — companies, figures and quotes are invented for this demo platform."),
    days: 1,
    views: 9800,
  },
  {
    title: "The Silent Majority of the Creator Economy Earn Less Than Rent",
    subtitle: "A fictional census of 100,000 creators reveals the real income distribution.",
    excerpt: "Everyone knows the top 1%. Here's what the other 99% actually earn.",
    categorySlug: "business",
    authorIndex: 5,
    tags: ["creator economy"],
    image: "cover-analytics.jpg",
    imageCaption: "Fictional analytics photography — demo content.",
    content:
      h2("The middle is invisible") +
      p("The creator economy is marketed by its winners. The fictional BUZZROOM census — run with a fictional analytics partner across 100,000 creators — tried to find the middle. It found a long, quiet tail: the median creator earns under local minimum wage.") +
      quote("The middle class of the creator economy is a group chat with a spreadsheet.") +
      h2("What the data shows") +
      ul(
        "Median monthly earnings: $380.",
        "Creators earning a full-time living: 6%.",
        "The strongest predictor of income? Not followers — consistency across two years.",
      ) +
      h3("The takeaway nobody wants") +
      p("The realistic path isn't virality; it's an audience small enough to answer back and a product they actually need. The census's most encouraging stat: creators who engage in comments weekly earn 2.4x more than silent ones.") +
      p("Fictional demonstration article — the census, figures and quotes are invented for this demo platform."),
    days: 8,
    views: 8100,
  },
  {
    title: "Brands Are Hiring 'Chief Vibes Officers' and Nobody Is Sure What They Do",
    subtitle: "A fictional job listing analysis of Gen Z marketing's weirdest title.",
    excerpt: "The role exists. The job description is a mood board.",
    categorySlug: "business",
    authorIndex: 6,
    tags: ["startups", "social media"],
    image: "cover-meeting.jpg",
    imageCaption: "Fictional workplace photography — demo content.",
    content:
      h2("The title that launched a thousand memes") +
      p("Fictional job boards now list dozens of 'Chief Vibes Officer' roles. BUZZROOM analyzed 40 of them. The responsibilities vary wildly: running a TikTok account, vetoing bad fonts, approving mascot costumes, and — in one fictional case — 'being online in a way that seems accidental'.") +
      quote("It's a community manager with permission to say 'no' to the CEO.") +
      h2("What the role actually is") +
      ul(
        "Real responsibilities: social voice, cultural fit checks, crisis de-escalation.",
        "Real reporting line: marketing, usually directly to the founder.",
        "Real requirement: the ability to be funny under legal review.",
      ) +
      h3("Should you want the job?") +
      p("The fictional hires BUZZROOM interviewed are optimistic and exhausted. One put it best: 'I translate the internet for the boardroom and the boardroom for the internet. Only one of them pays me in respect.'") +
      p("Fictional demonstration article — companies, listings and quotes are invented for this demo platform."),
    days: 12,
    views: 7300,
  },
  {
    title: "The Second-Hand Market for Digital Goods Is a Real Economy Now",
    subtitle: "Selling usernames, og accounts, game skins and expired usernames — a fictional market report.",
    excerpt: "Intangibles, sold with escrow and receipts.",
    categorySlug: "business",
    authorIndex: 5,
    tags: ["gaming", "web culture", "funding"],
    image: "cover-matrix.jpg",
    imageCaption: "Fictional digital-market photography — demo content.",
    content:
      h2("Objects that don't exist, sold for real money") +
      p("Fictional marketplaces now escrow the sale of things that never physically existed: rare game skins, short usernames, OG social handles, and — the most contested asset class — the memory of a fandom. The fictional market's annual volume crossed a billion dollars.") +
      quote("A username from 2011 is a piece of digital history, and history is expensive.") +
      h2("What trades hands") +
      ul(
        "OG handles: short or word-like usernames, priced like vanity plates.",
        "Game assets: skins and items with documented provenance.",
        "Domains of defunct fan sites — nostalgia at domain-registrar prices.",
      ) +
      h3("The rules") +
      p("Every fictional platform in this report requires escrow, receipts and dispute windows. The wild-west era of 'just trust me' is ending, mostly because the victims got organized.") +
      p("Fictional demonstration article — marketplaces, figures and quotes are invented for this demo platform."),
    days: 16,
    views: 6600,
  },
  {
    title: "Interns Are Running Brand Accounts — And Doing It Better",
    subtitle: "The fictional case for handing the keys to the youngest person in the room.",
    excerpt: "The room knew. The interns always knew. (A fictional report.)",
    categorySlug: "business",
    authorIndex: 6,
    tags: ["social media", "startups"],
    image: "cover-office.jpg",
    imageCaption: "Fictional workplace photography — demo content.",
    content:
      h2("The intern knew the meme was dead") +
      p("In the fictionalBUZZROOM audit of brand accounts, the funniest posts of the year came from accounts run by people under 23. The pattern is so consistent that agencies now promise 'intern-led voice' as a deliverable.") +
      quote("A brand account is an improv stage. Interns have been rehearsing their whole lives.") +
      h2("Why it works") +
      ul(
        "They know the formats three weeks before the trend reports do.",
        "They haven't been in a meeting where the joke got approved to death.",
        "They know when NOT to post — the rarest skill of all.",
      ) +
      h3("The safety net") +
      p("The best fictional setups pair interns with a senior 'voice editor' who handles legal, not jokes. The rule: the intern picks what to say; the senior picks when it can be said.") +
      p("Fictional demonstration article — brands, audits and quotes are invented for this demo platform."),
    days: 20,
    views: 5900,
  },
  {
    title: "The Rise of the 90-Minute Football Documentary",
    subtitle: "Clubs are releasing prestige documentaries like they're albums. A fictional analysis.",
    excerpt: "Training grounds are the new red carpets.",
    categorySlug: "sports",
    authorIndex: 3,
    tags: ["movies", "fandom"],
    image: "cover-stadium.jpg",
    imageCaption: "Fictional stadium photography — demo content.",
    content:
      h2("Football, but prestige TV") +
      p("Fictional clubs now release behind-the-scenes documentaries with the polish of a prestige drama: scored, color-graded, drip-fed weekly. The format turns squad depth charts into character arcs.") +
      quote("Fans used to watch 90 minutes. Now they watch 90 minutes ABOUT the 90 minutes.") +
      h2("Why clubs invest") +
      ul(
        "Casual fans convert to superfans at 3x the rate after a docuseries.",
        "Transfer windows become season finales.",
        "Players become characters — and characters sell shirts.",
      ) +
      h3("The risk") +
      p("The dressing room. Fictional club media officers describe the compromise as 'access with a veto'. The stories that make the final cut are the ones the captain would tell at dinner.") +
      p("Fictional demonstration article — clubs, shows and figures are invented for this demo platform."),
    days: 2,
    views: 13400,
  },
  {
    title: "The Marathon Fork: Why Runners Are Racing Twice in One Day",
    subtitle: "The fictional endurance trend that sounds like a typo and feels like a religion.",
    excerpt: "Morning half, evening half. The internet calls it 'double dip day'.",
    categorySlug: "sports",
    authorIndex: 3,
    tags: ["marathon", "wellness"],
    image: "cover-track.jpg",
    imageCaption: "Fictional track photography — demo content.",
    content:
      h2("Two races, one medal, zero regrets") +
      p("The fictional running world's newest flex isn't a faster time — it's TWO races in one day. Morning 10K, evening half marathon, one very confused fitness tracker. Run clubs host 'double dip days' with aid stations that serve both gels and dumplings.") +
      quote("People asked why. The internet answered: because it's there, twice.") +
      h2("The format, itemized") +
      ul(
        "Morning race: fast, flat, 'for the splits'.",
        "Evening race: 'for the plot', usually themed, always hungry.",
        "The medal: a two-part puzzle. Collectors are unwell about it.",
      ) +
      h3("Is it healthy?") +
      p("Fictional sports doctors are split, which is fitting. Their consensus: fine for trained runners, catastrophic as a personality. The trend's most honest participant wore a shirt that said 'I did this for the photo'.") +
      p("Fictional demonstration article — races, figures and quotes are invented for this demo platform."),
    days: 9,
    views: 10200,
  },
  {
    title: "Esports Bootcamps Are Recruiting From Universities Now",
    subtitle: "Fictional varsity programs are feeding professional rosters — with actual curricula.",
    excerpt: "The esports scholarship pipeline, explained.",
    categorySlug: "sports",
    authorIndex: 3,
    tags: ["esports", "gaming"],
    image: "cover-gaming.jpg",
    imageCaption: "Fictional esports training photography — demo content.",
    content:
      h2("Homework, then ranked") +
      p("Fictional universities now run esports bootcamps with real coaching staff, film rooms and — the surprisingly normal part — mandatory sleep schedules. Professional fictional rosters scout directly from the programs.") +
      quote("We don't recruit aim. We recruit attitude, then teach the aim.") +
      h2("Inside the program") +
      ul(
        "Scrims four nights a week, VOD review every morning.",
        "Sports psychologists on staff — burnout is the real final boss.",
        "Academic requirements are non-negotiable: pros need careers after the career.",
      ) +
      h3("The pipeline results") +
      p("Of the fictional graduating class, eleven players signed pro or academy contracts. The rest stayed in the industry as coaches and analysts — the quiet middle the traditional sports world took decades to build.") +
      p("Fictional demonstration article — universities, programs and figures are invented for this demo platform."),
    days: 13,
    views: 8800,
  },
  {
    title: "The Sports Card Boom Isn't Nostalgia — It's Finance in a Jersey",
    subtitle: "A fictional look at the trading-card market's second act.",
    excerpt: "Grading slabs, live breaks and the new collectibles economy.",
    categorySlug: "sports",
    authorIndex: 3,
    tags: ["pop culture", "funding"],
    image: "cover-sneakers.jpg",
    imageCaption: "Fictional collectibles photography — demo content.",
    content:
      h2("Cardboard with a balance sheet") +
      p("The fictional sports card market cooled from its 2021 peak and came back structured: grading slabs, fractional ownership, live 'breaks' where collectors buy spots on a sealed box like raffle tickets. It's less nostalgia, more asset class.") +
      quote("Your dad collected memories. You collect amortized cardboard.") +
      h2("The new mechanics") +
      ul(
        "Live breaks: community-owned boxes, opened on stream, cards split by slot.",
        "Grading arbitrage: raw cards bought at shows, graded, resold at premiums.",
        "Team-first collectors: fandom drives the price floor, not speculation.",
      ) +
      h3("Who's winning") +
      p("Fictional shop owners report the healthiest year since the boom: fewer flippers, more fans. The cards that hold value, they say, are the ones tied to moments people actually watched.") +
      p("Fictional demonstration article — markets, figures and quotes are invented for this demo platform."),
    days: 17,
    views: 7400,
  },
  {
    title: "The 2 a.m. Gym Boom: Why Fitness Went Nocturnal",
    subtitle: "24-hour fictional gyms report a quiet, weirdly spiritual midnight crowd.",
    excerpt: "The loneliest hour is now the busiest.",
    categorySlug: "sports",
    authorIndex: 3,
    tags: ["wellness", "nightlife"],
    image: "cover-gym.jpg",
    imageCaption: "Fictional gym photography — demo content.",
    content:
      h2("The 2 a.m. set") +
      p("Fictional 24-hour gyms report a new demographic: the 2 a.m. crowd. Not bodybuilders — nurses, bartenders, streamers and people whose group chats never sleep. The vibe, members say, is closer to a library than a locker room.") +
      quote("At 2 a.m. nobody judges anyone. We're all just there instead of doom-scrolling.") +
      h2("Why nights work") +
      ul(
        "No queues for equipment — the whole floor is yours.",
        "The playlist is personal: headphones in, world off.",
        "Sleep experts are horrified. Members report the best sleep of their lives.",
      ) +
      h3("The business of quiet") +
      p("Fictional gym chains are adding night staffing and 'silent hours' — no drop sets, no grunting, phones on the rack. The membership tier sells out in cities where the internet never closes.") +
      p("Fictional demonstration article — gyms, figures and quotes are invented for this demo platform."),
    days: 21,
    views: 6300,
  },
  {
    title: "The Group Chat Is the New Neighborhood Watch",
    subtitle: "Fictional cities are discovering that hyperlocal safety starts with a pinned message.",
    excerpt: "Ten blocks, one chat, zero drama (mostly).",
    categorySlug: "news",
    authorIndex: 0,
    tags: ["social media", "web culture"],
    image: "cover-nightcity.jpg",
    imageCaption: "Fictional city photography — demo content.",
    content:
      h2("Safety at the speed of typing") +
      p("Fictional city councils noticed something: the fastest 'reports' no longer come through hotlines — they come from block-level group chats. Packages, power cuts, a raccoon with an attitude. The chats are unofficial, wildly active and, according to fictional police liaisons, genuinely useful.") +
      quote("The dispatch line rings in an emergency. The group chat knows everything else.") +
      h2("What makes them work") +
      ul(
        "Small scope: one street or one building, not one suburb.",
        "Named admins and a 'no politics' rule that actually holds.",
        "A weekly pinned summary — the 'block bulletin'.",
      ) +
      h3("The next step") +
      p("Three fictional cities launched official chat liaisons — staff who read the block bulletins and route real issues to the right department. Response times, per the pilot data, dropped 30%.") +
      p("Fictional demonstration article — cities, figures and quotes are invented for this demo platform."),
    days: 3,
    views: 11800,
  },
  {
    title: "The Library Renaissance Is Being Livestreamed",
    subtitle: "Fictional libraries report record Gen Z visits — for rooms, not just books.",
    excerpt: "Free wifi, free warmth, no algorithm.",
    categorySlug: "news",
    authorIndex: 0,
    tags: ["web culture", "interiors"],
    image: "cover-interior.jpg",
    imageCaption: "Fictional library photography — demo content.",
    content:
      h2("The third place strikes back") +
      p("Fictional libraries report their youngest attendance in decades. The draw isn't a specific book — it's the offer no app can match: a warm, quiet, free room with fast wifi and no engagement metrics.") +
      quote("The library is the last place online where nothing is trying to be picked.") +
      h2("What changed") +
      ul(
        "'Silent study' reservations — bookable like coworking desks.",
        "Creator studios: free green rooms and podcast booths in six fictional branches.",
        "Book clubs with waiting lists — the algorithm-proof book rec.",
      ) +
      h3("The funding case") +
      p("Cities that invested saw fictional foot traffic rise 45% in two years. The librarians' ask is simple: treat us like the community infrastructure we are, because the internet can't be a room.") +
      p("Fictional demonstration article — libraries, figures and quotes are invented for this demo platform."),
    days: 11,
    views: 9600,
  },
  {
    title: "The Four-Day Week Arrived in Newsrooms (And Survived)",
    subtitle: "A fictional year of four-day publishing, reviewed honestly.",
    excerpt: "Fewer days, same news cycle. Here's what broke and what didn't.",
    categorySlug: "news",
    authorIndex: 0,
    tags: ["startups"],
    image: "cover-womanwork.jpg",
    imageCaption: "Fictional newsroom photography — demo content.",
    content:
      h2("The experiment, one year later") +
      p("Three fictional digital newsrooms ran four-day publishing weeks for a full year. The verdict: sustainable, with one hard rule — the internet does not take Fridays off, so neither do the scheduled posts.") +
      quote("We didn't publish less. We published less badly.") +
      h2("What broke") +
      ul(
        "Friday breaking news — solved with a rolling weekend desk.",
        "The myth of the 9 a.m. all-hands — replaced by one written brief.",
        "'Urgent' meetings — down 80%, and nobody filed a complaint.",
      ) +
      h3("What improved") +
      p("Scoops: up (longer shifts, deeper reporting). Retention: up 25%. The fictional editors' summary: 'the news didn't slow down — the chaos did.'") +
      p("Fictional demonstration article — newsrooms, figures and quotes are invented for this demo platform."),
    days: 14,
    views: 8900,
  },
  {
    title: "The Water Sommeliers Are Coming to Your Favorite Restaurant",
    subtitle: "Fictional tasting menus now pair water courses. Genuinely, a report.",
    excerpt: "Sparkling with oysters, still with steak, glacial for dessert.",
    categorySlug: "lifestyle",
    authorIndex: 4,
    tags: ["food"],
    image: "cover-cafe.jpg",
    imageCaption: "Fictional restaurant photography — demo content.",
    content:
      h2("Water, but with a menu") +
      p("Fictional restaurants are hiring water sommeliers. Before you laugh: the pairings work. Sparkling cuts through fried food; still spring water flatters delicate fish; mineral-heavy pours stand up to red meat the way a bold wine would.") +
      quote("Wine gets complicated because of alcohol. Water gets complicated because of the earth.") +
      h2("The tasting card") +
      ul(
        "Course 1: glacial melt-style water, served at 8°C — 'the amuse-bouche'.",
        "Course 3: still spring, low mineral — 'the refresher'.",
        "Course 5: high-mineral sparkling — 'the steak's best friend'.",
      ) +
      h3("The skeptic test") +
      p("BUZZROOM's fictional tasting panel — skeptics included — correctly identified pairings blind, 6 out of 9 times. The trend is pretentious. The trend is also delicious. Both can be true.") +
      p("Fictional demonstration article — restaurants, menus and figures are invented for this demo platform."),
    days: 4,
    views: 10700,
  },
  {
    title: "The Silent Walking Club Has 4,000 Members and No Group Chat",
    subtitle: "Fictional city walkers meet, walk in total silence, and leave.",
    excerpt: "The anti-run-club: no pace groups, no chat, no photos.",
    categorySlug: "lifestyle",
    authorIndex: 4,
    tags: ["wellness", "nightlife"],
    image: "cover-running.jpg",
    imageCaption: "Fictional walking photography — demo content.",
    content:
      h2("Walking, but make it nothing") +
      p("The fictional Silent Walking Club meets at 6 p.m. sharp, walks for exactly one hour in complete silence, and disperses without a word. Founded by a burned-out community manager, it's the fastest-growing wellness trend in three fictional cities.") +
      quote("I spent all day performing online. The walk is the one hour I don't.") +
      h2("The rules (all three)") +
      ul(
        "Silence for the whole hour.",
        "No photos — the memory is the content.",
        "If you must sneeze, you must leave.",
      ) +
      h3("Why it spread") +
      p("Members describe it as 'a group chat without the group chat' — presence without performance. The club's only marketing is a hand-drawn poster. Fictional attendance doubled after someone posted ABOUT the no-posting rule, which the founder calls 'the final irony'.") +
      p("Fictional demonstration article — clubs, figures and quotes are invented for this demo platform."),
    days: 10,
    views: 9200,
  },
  {
    title: "The Cookware Carousel: Why Every Feed Is Selling Pans Now",
    subtitle: "Fictional consumer analysts on the kitchen-content boom.",
    excerpt: "Restock videos, pan reveals, and the $90 egg pan.",
    categorySlug: "lifestyle",
    authorIndex: 6,
    tags: ["food", "interiors"],
    image: "cover-cafe.jpg",
    imageCaption: "Fictional kitchen photography — demo content.",
    content:
      h2("The pan is the new sneaker") +
      p("Fictional consumer feeds are dominated by cookware: restock videos, 'what's in my kitchen' tours, and a $90 egg pan that sold out for four fictional months. The kitchen is the new flex — visible in every home-video format since 2020.") +
      quote("Nobody sees your car on camera. Everyone sees your pan.") +
      h2("What the feed loves") +
      ul(
        "Restock ASMR: the unboxing of staples, a genre unto itself.",
        "The 'dinner from what we had' format — relatability with a crisp sear.",
        "Pan lore: which fictional chef uses which carbon steel, argued like sneakers.",
      ) +
      h3("The honesty clause") +
      p("Fictional reviewers call out the economics: a $90 egg pan cooks eggs exactly like a $20 pan if you preheat properly. The audience knows. They buy the $90 pan anyway, for the feed.") +
      p("Fictional demonstration article — brands, figures and quotes are invented for this demo platform."),
    days: 15,
    views: 7700,
  },
  {
    title: "The Robotaxi Map Is Quietly Expanding to Second-Tier Cities",
    subtitle: "A fictional mobility report from the smaller cities that got the cars first.",
    excerpt: "The big metros waitlisted. The suburbs just… started riding.",
    categorySlug: "tech",
    authorIndex: 1,
    tags: ["AI", "web culture"],
    image: "cover-city.jpg",
    imageCaption: "Fictional robotaxi photography — demo content.",
    content:
      h2("The quiet rollout") +
      p("While fictional megacities argued over permits, three second-tier cities just… started riding. Robotaxis, fully driverless, on mapped routes to the mall, the stadium and the hospital. Ridership, per fictional operator data: 90,000 rides a month, with a 4.8 rating.") +
      quote("The cities that waited for consensus are still waiting. The ones that wrote rules are riding.") +
      h2("What riders say") +
      ul(
        "The car is slow on purpose — 'it drives like my most careful aunt'.",
        "Late-night safety is the killer use case, not commuting.",
        "Every rider films the empty driver's seat. Every single one.",
      ) +
      h3("What's next") +
      p("The fictional operators' roadmap: overnight service for shift workers, hospital routes, and — the biggest unlock — paratransit partnerships that give independence back to riders who can't drive.") +
      p("Fictional demonstration article — operators, cities and figures are invented for this demo platform."),
    days: 5,
    views: 11200,
  },
  {
    title: "The Password Manager Era Is Ending (Because Passkeys Won)",
    subtitle: "A fictional UX report on the death of the password, year three.",
    excerpt: "No passwords, no resets, no sticky notes. Just your face.",
    categorySlug: "tech",
    authorIndex: 1,
    tags: ["privacy", "AI"],
    image: "cover-circuit.jpg",
    imageCaption: "Fictional security photography — demo content.",
    content:
      h2("The year of living passkey-ly") +
      p("Fictional login data shows passkeys crossed 60% adoption among major consumer apps. The password — 60 years old, famously forgotten, catastrophically reused — is finally entering retirement.") +
      quote("The best password is the one that doesn't exist. The second best is 'correct horse battery staple'. You can do better.") +
      h2("What changed") +
      ul(
        "Browser sync made passkeys portable across devices.",
        "Recovery flows got humane: a backup passkey, printed like a birth certificate.",
        "IT departments stopped enforcing 90-day rotations — the forgotten rule that created the sticky notes.",
      ) +
      h3("The last holdouts") +
      p("Banking. Fictional security officers cite compliance older than the smartphone. The prediction from fictional analysts: the last password will die in a compliance meeting, quietly, of natural causes.") +
      p("Fictional demonstration article — tools, data and quotes are invented for this demo platform."),
    days: 18,
    views: 10400,
  },
  {
    title: "The DM Is the New Inbox: Why Every App Became Messaging",
    subtitle: "A fictional platform report on the 'everything is DMs' economy.",
    excerpt: "Shopping in DMs, support in DMs, invoicing in DMs.",
    categorySlug: "tech",
    authorIndex: 7,
    tags: ["social media", "startups"],
    image: "micro-phone.jpg",
    imageCaption: "Fictional messaging photography — demo content.",
    content:
      h2("Conversations are the new checkout") +
      p("Fictional commerce data shows half of small-business sales now close inside DMs. The inbox replaced the website: product questions in DMs, negotiation in DMs, the invoice — yes — in DMs.") +
      quote("The website is a brochure. The DM is the store.") +
      h2("What the platforms changed") +
      ul(
        "In-chat payments: approved in three fictional markets first.",
        "Saved replies for sellers — the inbox with templates.",
        "Business folders: one inbox, three personas (sales, support, spam).",
      ) +
      h3("The catch") +
      p("Fictional sellers report the platform tax: one algorithm change and the storefront closes. The smart ones keep a 'dm-to-email' bridge — the digital equivalent of getting a customer's phone number.") +
      p("Fictional demonstration article — platforms, figures and quotes are invented for this demo platform."),
    days: 19,
    views: 9500,
  },
  {
    title: "The Sleep Tech Backlash Is Led by Sleep Scientists",
    subtitle: "Fictional researchers explain why your ring is making your sleep worse.",
    excerpt: "Orthosomnia: when tracking your sleep ruins your sleep.",
    categorySlug: "lifestyle",
    authorIndex: 4,
    tags: ["wellness", "AI"],
    image: "cover-apartment.jpg",
    imageCaption: "Fictional bedroom photography — demo content.",
    content:
      h2("The score is the problem") +
      p("Fictional sleep researchers have a name for it: orthosomnia — anxiety about sleep data that ruins actual sleep. Their finding: patients who stop tracking sleep scores report sleeping better within weeks.") +
      quote("Your body has run sleep for 200,000 years. Last night it didn't need your review.") +
      h2("What the scientists recommend") +
      ul(
        "Track habits, not scores: caffeine, light, wake time.",
        "One week of data per quarter — enough to spot patterns, not enough to obsess.",
        "If the ring makes you sleep worse, the ring is the bug.",
      ) +
      h3("The industry responds") +
      p("Fictional wearable makers are adding 'score-free' modes and bedtime meditations with zero numbers. The best feature, per early users: a sunrise alarm that doesn't tell you how you slept. It just ends the night.") +
      p("Fictional demonstration article — researchers, figures and quotes are invented for this demo platform."),
    days: 6,
    views: 10100,
  },
  {
    title: "The Concert Ticket Office Goes Digital-Only (And Scalpers Hate It)",
    subtitle: "Fictional venues bind tickets to faces. The resale market is not amused.",
    excerpt: "Your face is the ticket. The bots are unemployed.",
    categorySlug: "entertainment",
    authorIndex: 6,
    tags: ["music", "nightlife"],
    image: "event-arena.jpg",
    imageCaption: "Fictional venue photography — demo content.",
    content:
      h2("The face is the ticket") +
      p("Fictional arenas switched to face-bound digital tickets: no printouts, no transfers, no bots. Entry takes four seconds per person, according to venue data. Scalpers, for the first time in a generation, are listing 'vibes'.") +
      quote("We didn't beat the scalpers with law. We beat them with a camera.") +
      h2("How it works") +
      ul(
        "Opt-in face enrollment at purchase — deleted 48 hours after the show.",
        "Name changes allowed once, for the friend you actually want to bring.",
        "Resale at face value only, inside the official app.",
      ) +
      h3("The trade-offs, honestly") +
      p("Privacy advocates want the deletion audited, and they should. The fictional venues that publish third-party deletion reports sell out first. Trust, it turns out, is a feature.") +
      p("Fictional demonstration article — venues, figures and quotes are invented for this demo platform."),
    days: 7,
    views: 12300,
  },
  {
    title: "The Movie Theater Snack Bar Became a Chef's Table",
    subtitle: "Fictional cinemas hired real kitchens. The popcorn isn't going anywhere.",
    excerpt: "Dinner and a movie, minus the dinner reservation.",
    categorySlug: "entertainment",
    authorIndex: 6,
    tags: ["movies", "food"],
    image: "cover-popcorn.jpg",
    imageCaption: "Fictional cinema-snack photography — demo content.",
    content:
      h2("The pre-show menu") +
      p("Fictional cinemas partnered with local chefs for pre-show menus: order at your seat, served before trailers. The classic popcorn stays — with truffle salt as an optional, controversial upgrade.") +
      quote("We're not competing with restaurants. We're competing with the drive-through you were going to hit after.") +
      h2("What's on the tray") +
      ul(
        "The 20-minute menu: small plates timed to the runtime.",
        "Local chef residencies — a different kitchen every month.",
        "The popcorn remains sacred. The truffle salt remains divisive.",
      ) +
      h3("Does it pay?") +
      p("Fictional operators report food revenue up 60% and, surprisingly, ticket sales up too — dinner-and-a-movie in one seat kills two scrolls with one trip. The evening out is back.") +
      p("Fictional demonstration article — cinemas, menus and figures are invented for this demo platform."),
    days: 12,
    views: 8600,
  },
  {
    title: "The Standing-Ovement: Why Audiences Stand Up First Now",
    subtitle: "A fictional theater etiquette report on the standing ovation inflation.",
    excerpt: "Standing ovations used to mean something. Now they mean the show ended.",
    categorySlug: "culture",
    authorIndex: 6,
    tags: ["pop culture", "fandom"],
    image: "cover-cinema.jpg",
    imageCaption: "Fictional theater photography — demo content.",
    content:
      h2("Ovation inflation") +
      p("Fictional theater reporters document a phenomenon: standing ovations now start before the final bow, sometimes mid-scene. Critics call it 'ovation inflation'. The audience calls it 'being part of it'.") +
      quote("The standing ovation used to be earned. Now it's expected, like an exit.") +
      h2("The theories") +
      ul(
        "Camera culture: the moment exists to be recorded, and standing reads better.",
        "Group chat pressure: 'were you at THE ovation?'",
        "Sincerity inflation: harder to express, so we express more.",
      ) +
      h3("The counter-movement") +
      p("Fictional performers are asking audiences to stay seated until the curtain call. The strongest ovation, one director argued, 'is the silence after the last line — if you can hold it'.") +
      p("Fictional demonstration article — productions, figures and quotes are invented for this demo platform."),
    days: 13,
    views: 6900,
  },
  {
    title: "The Zine Comeback Is Analog, Angry and Free",
    subtitle: "Fictional print zines are back — photocopied, stapled, distributed by hand.",
    excerpt: "No algorithm, no metrics, no mercy.",
    categorySlug: "culture",
    authorIndex: 2,
    tags: ["web culture", "pop culture"],
    image: "micro-arcade.jpg",
    imageCaption: "Fictional zine photography — demo content.",
    content:
      h2("Print is a format, not a funeral") +
      p("Fictional zine fairs report record tables: photocopied rants, hand-stapled comics, mixtape reviews with typos worn as medals. The distribution model is beautifully dumb: left stacks in cafes, handed out at shows, traded by mail.") +
      quote("A zine can't be cancelled. It can be photocopied.") +
      h2("Why now") +
      ul(
        "Every online post is a performance metric. A zine has no analytics, so it can be honest.",
        "Print runs of 50 create scarcity — the collector culture knows scarcity.",
        "The photocopier is the cheapest printing press ever invented.",
      ) +
      h3("The economics") +
      p("Fictional zinesters break even on page six. The point was never profit — it's having written something that can be left in a cafe for a stranger. The stranger is the point.") +
      p("Fictional demonstration article — zines, fairs and quotes are invented for this demo platform."),
    days: 22,
    views: 5800,
  },
  {
    title: "The Public Pool Got a Facelift and a Waiting List",
    subtitle: "Fictional cities rediscovered the cheapest happiness infrastructure there is.",
    excerpt: "Chlorine, concrete and a season pass that costs less than two coffees.",
    categorySlug: "news",
    authorIndex: 0,
    tags: ["interiors", "wellness"],
    image: "cover-court.jpg",
    imageCaption: "Fictional pool photography — demo content.",
    content:
      h2("The cheapest happiness per square meter") +
      p("Fictional parks departments renovated their public pools and something unexpected happened: waiting lists. Not for lap lanes — for the communal everything: swim clubs for seniors, teen nights, aqua-yoga that books out in minutes.") +
      quote("A public pool is a stadium where everyone has a good time.") +
      h2("What the renovation included") +
      ul(
        "Free swim lessons for every second-grader — the enrollment pipeline nobody expected.",
        "Night swimming with underwater lights, the most-photographed municipal amenity of the summer.",
        "Concessions run by the swim team as a fundraiser.",
      ) +
      h3("The lesson for cities") +
      p("The fictional renovation cost less than one highway on-ramp. Attendance tripled. The pool, one council member admitted, 'turned out to be a civic building'.") +
      p("Fictional demonstration article — cities, pools and figures are invented for this demo platform."),
    days: 2,
    views: 9100,
  },
  {
    title: "The Award Season Came for Streaming Exclusives — And Lost",
    subtitle: "Fictional award voters still prefer theatrical releases. The data is blunt.",
    excerpt: "The trophy, it turns out, has a favorite screen size.",
    categorySlug: "entertainment",
    authorIndex: 6,
    tags: ["movies", "streaming"],
    image: "cover-cinema.jpg",
    imageCaption: "Fictional award-season photography — demo content.",
    content:
      h2("The screen size effect") +
      p("Fictional award analysts tracked five years of nominations: streaming-first films underperform theatrical releases in the major categories by a consistent margin, even when critics rank them equally. Voters, it seems, associate bigness with quality.") +
      quote("A great film on a phone is a great film. But the ballot remembers the premiere.") +
      h2("What studios learned") +
      ul(
        "The theatrical window is an awards strategy, not just a revenue strategy.",
        "Day-and-date releases cost awards credibility — the 'small screen' stigma is real.",
        "The winning hybrid: 45 days exclusive, then streaming, then awards.",
      ) +
      h3("The counter-case") +
      p("Two fictional streaming originals won big this year — both had limited theatrical runs first. The lesson is now printed in every fictional distribution memo: if you want the trophy, buy the screen.") +
      p("Fictional demonstration article — studios, awards and figures are invented for this demo platform."),
    days: 5,
    views: 8700,
  },
  {
    title: "The Karaoke Renaissance Is Powered by Scoring Apps",
    subtitle: "Fictional karaoke nights got competitive. The apps have leaderboards now.",
    excerpt: "Pitch accuracy is the new high score.",
    categorySlug: "entertainment",
    authorIndex: 4,
    tags: ["music", "nightlife"],
    image: "micro-stage.jpg",
    imageCaption: "Fictional karaoke photography — demo content.",
    content:
      h2("The leaderboard changes everything") +
      p("Fictional karaoke bars adopted scoring apps and the room transformed. Casual singing became ranked singing. Regulars have stats. There are leagues. One bar's leaderboard is updated like a sports table, complete with a relegation zone.") +
      quote("Scoring made karaoke a sport. Some nights it's played like one.") +
      h2("The new etiquette") +
      ul(
        "Song choice is strategy: crowd-pleasers score high, risk is rewarded.",
        "Duets score as one entry — choose your partner like a teammate.",
        "The 'friendship pass' lets you skip a bad score once per month.",
      ) +
      h3("Does it ruin the fun?") +
      p("Fictional bar owners say the opposite: scoring gave nervous singers a framework, and the numbers created inside jokes that keep rooms full. The best score of the fictional season? 97.8 — on a song chosen specifically because it is unsingable.") +
      p("Fictional demonstration article — bars, apps and figures are invented for this demo platform."),
    days: 8,
    views: 8200,
  },
  {
    title: "The Keyboard Is the New Fashion Item",
    subtitle: "Custom mechanical keyboards became a personality trait. A fictional style report.",
    excerpt: "Sound profile is the new colorway.",
    categorySlug: "tech",
    authorIndex: 1,
    tags: ["gaming", "web culture"],
    image: "cover-code.jpg",
    imageCaption: "Fictional keyboard photography — demo content.",
    content:
      h2("Clack is a dialect") +
      p("Fictional style writers have officially added keyboards to the personal-style canon: the case, the keycaps, the switches and — above all — the sound. Videos that are just typing sounds earn millions of plays. It's fashion you can hear.") +
      quote("You can tell a person by their keyboard the way you used to tell them by their sneakers.") +
      h2("The style system") +
      ul(
        "Sound profiles: thock, clack, poppy — argued like wine notes.",
        "Keycap sets drop in limited runs and resell like sneakers.",
        "The office hedge: a silent-tactile build for the meeting-heavy week.",
      ) +
      h3("The entry point") +
      p("Fictional beginners start with one switch swap and end up with a drawer of parts, according to everyone in the hobby. 'It's not spending. It's research,' insists a fictional collector with, notably, seven boards.") +
      p("Fictional demonstration article — keyboards, figures and quotes are invented for this demo platform."),
    days: 9,
    views: 7900,
  },
  {
    title: "The Great Second-Hand Furniture Hunt Became a Sport",
    subtitle: "Fictional marketplace athletes time their pickups like races.",
    excerpt: "Dawn set alerts, trunk Tetris and the glory of a free dresser.",
    categorySlug: "lifestyle",
    authorIndex: 2,
    tags: ["interiors", "web culture"],
    image: "cover-apartment.jpg",
    imageCaption: "Fictional marketplace-haul photography — demo content.",
    content:
      h2("The pickup window is a competition") +
      p("Fictional marketplace listings for good furniture vanish in minutes, spawning a subculture of competitive thrifters: saved searches with instant alerts, trunk measured to the centimeter, and the legendary 'dawn run' for a free dresser.") +
      quote("The dresser was free. The 6 a.m. drive was the price. Worth it.") +
      h2("The tactics") +
      ul(
        "Alert thresholds: price below X or the words 'must go today'.",
        "The trunk kit: blankets, straps, and a friend who owes you one.",
        "Sandbagging: asking a question to hold the item while you drive. Controversial.",
      ) +
      h3("The real prize") +
      p("Fictional second-hand hunters report the deepest satisfaction isn't the discount — it's the story. Every piece has a previous life, and the retelling is the furniture's real finish.") +
      p("Fictional demonstration article — marketplaces, figures and quotes are invented for this demo platform."),
    days: 11,
    views: 7600,
  },
  {
    title: "The Late-Night Monologue Moved to Streaming (And Got Better)",
    subtitle: "Fictional comedy hosts discovered the 9 a.m. audience.",
    excerpt: "Monologues now drop at breakfast, and the jokes are about last night's group chat.",
    categorySlug: "entertainment",
    authorIndex: 6,
    tags: ["tv", "celebrity"],
    image: "micro-stage.jpg",
    imageCaption: "Fictional comedy-stage photography — demo content.",
    content:
      h2("The morning-after monologue") +
      p("Fictional late-night hosts moved their monologues to streaming drops at 9 a.m. — covering the discourse that happened while the audience slept. The jokes got fresher because the targets were still trending.") +
      quote("We used to joke about last night at 11:35 p.m. Now we joke about it while the group chat is still arguing.") +
      h2("What changed in the room") +
      ul(
        "Live studio audiences were replaced by 'comment-section pen'.",
        "Monologues are cut for clips first, watched second.",
        "The bandleader still exists. Some things are sacred.",
      ) +
      h3("The ratings verdict") +
      p("Fictional numbers show the 9 a.m. drop outperforming the traditional slot by 2.1x among under-30s — without cannibalizing the TV edit. Two releases, one show, zero disk shows.") +
      p("Fictional demonstration article — hosts, shows and figures are invented for this demo platform."),
    days: 16,
    views: 7100,
  },
];

// ---------------------------------------------------------------------------
// microblogs — Quick Reads (fictional)
// ---------------------------------------------------------------------------

interface MicroblogSeed {
  title: string;
  description: string;
  categorySlug: string;
  authorIndex: number;
  cover: string;
  days: number;
  featured?: boolean;
  slides: Array<{ title?: string; body: string; media?: string }>;
}

const MICROBLOGS: MicroblogSeed[] = [
  {
    title: "POV: You Went Outside This Weekend",
    description: "A field guide to touching grass, presented in three increasingly dramatic slides.",
    categorySlug: "lifestyle",
    authorIndex: 4,
    cover: "micro-camera.jpg",
    days: 2,
    featured: true,
    slides: [
      { title: "Slide 1 — The Departure", body: "You put on real pants. This is already the biggest achievement of the week. The sun is suspiciously bright. Your group chat asks for proof." },
      { title: "Slide 2 — The Event", body: "There is a line. There is always a line. You take a photo of the line, which somehow makes the line worth it. A stranger's dog becomes the best part of your day." },
      { title: "Slide 3 — The Return", body: "You get home at 9 p.m. — ancient hours. You post one story. You close your phone with the deep satisfaction of someone who has, briefly, been outside. Fictional demo content." },
    ],
  },
  {
    title: "The Week in Memes, Explained by Someone Who Was There",
    description: "Four moments your timeline metabolized at record speed. Fictional memes, real energy.",
    categorySlug: "culture",
    authorIndex: 4,
    cover: "micro-phone.jpg",
    days: 4,
    slides: [
      { title: "The Format of the Week", body: "It started with one screenshot, as these things do. By Tuesday there were variations in eleven languages. By Thursday, brands had ruined it, which is how you know it's over." },
      { title: "The Comeback Award", body: "A 2014 meme returned from the dead and Gen Z adopted it like it never left. Vintage formats are the new vinyl." },
      { title: "The Controversy", body: "Half the internet found it hilarious. The other half found it 'so 2022'. The quote-tweets were brutal. The meme survived on irony alone." },
      { title: "The Legacy", body: "It will be referenced in group chats for six more days, then retire honorably. Fictional demo content — no real memes were harmed." },
    ],
  },
  {
    title: "5 Songs That Own This Month",
    description: "A rapid-fire listening guide for your commute, your gym era and your 2 a.m. spiral.",
    categorySlug: "music",
    authorIndex: 0,
    cover: "event-headphones.jpg",
    days: 5,
    featured: true,
    slides: [
      { title: "1. The Earworm", body: "Three chords, one hook, zero chance of escape. It has been stuck in the newsroom's head for nine days. Send help. (Fictional track.)" },
      { title: "2. The Slow Burn", body: "Starts quiet, ends enormous. Best experienced with headphones on a night bus. The bridge is a religious experience." },
      { title: "3. The Dance Floor Confession", body: "Lyrically devastating, sonically a party. Perfect for crying at 130 BPM. The fictional charts cannot decide which genre it belongs to." },
      { title: "4. The Deep Cut", body: "Track four, twelve seconds in. The one the fandom insists is 'about' something. The artist stays silent, which means they're right." },
      { title: "5. The Closer", body: "The song every DJ drops at exactly 1:40 a.m. You know the one. Demo content — the playlist is fictional, the feeling is real." },
    ],
  },
  {
    title: "Red Carpet, But Make It Chaos",
    description: "The fictional season's most unhinged fashion moments, ranked by collective screaming.",
    categorySlug: "culture",
    authorIndex: 2,
    cover: "cover-fashion.jpg",
    days: 7,
    slides: [
      { title: "The Look That Broke the Feed", body: "One actor wore something structurally impossible. Structural engineers (unofficial, in the replies) are still debating its load-bearing capacity." },
      { title: "The Understated Winner", body: "Amid the chaos, one clean silhouette silenced every stylist account simultaneously. Sometimes the flex is restraint." },
      { title: "The Internet's Verdict", body: "The discourse lasted 48 hours, produced 12 think-pieces and one accidental feminist manifesto. Fictional celebrities, real energy. Demo content." },
    ],
  },
  {
    title: "Your Camera Roll Is a Time Capsule",
    description: "Three slides on why Gen Z treats screenshots like archaeology.",
    categorySlug: "tech",
    authorIndex: 1,
    cover: "micro-phone.jpg",
    days: 9,
    slides: [
      { title: "The Strata", body: "Scroll down far enough and you hit the ancient layer: memes about a cancelled app, a screenshot of a convo with someone you no longer talk to, one blurry photo of a cat." },
      { title: "The Artifact", body: "Everyone has one image they cannot explain and cannot delete. It functions as an emotional save point." },
      { title: "The Archive", body: "Storage-full warnings are modern-day pressure to curate. We archive our lives in 12-second bursts. Fictional reflections, demo content." },
    ],
  },
  // ---- v3 expansion — filling the required counts ----
  {
    title: "The Group Chat Power Rankings",
    description: "A totally objective, definitely not petty ranking of group chat archetypes.",
    categorySlug: "culture",
    authorIndex: 7,
    cover: "micro-phone.jpg",
    days: 1,
    featured: true,
    slides: [
      { title: "S-Tier: The Link Dropper", body: "Posts exactly what the chat needed 20 minutes before anyone asked. Never over-explains. Never posts selfies. A ghost with impeccable sources." },
      { title: "A-Tier: The Keeper of Plans", body: "Actually books the restaurant. Actually makes the group photo happen. Will be referenced with reverence for decades." },
      { title: "B-Tier: The Reactor", body: "Never types. Reacts to everything with the same three emojis. Present in spirit, absent in words. Honestly? Relatable." },
      { title: "C-Tier: The 3 a.m. Essayist", body: "Nine messages in a row, each one a thesis. You will read all of them. You will not reply. Fictional taxonomy — demo content." },
    ],
  },
  {
    title: "Songs That Sound Like Summer Evening Walks",
    description: "Four fictional tracks for golden hour, graded by exact shade of sunset.",
    categorySlug: "music",
    authorIndex: 0,
    cover: "event-headphones.jpg",
    days: 3,
    slides: [
      { title: "6:45 p.m. — The Warm-Up", body: "Acoustic, unhurried, one hand in your pocket. The song you play while locking the door." },
      { title: "7:20 p.m. — The Golden Hour", body: "Synths like heat haze. This one gets the skyline shot. You will slow your walking pace unconsciously." },
      { title: "7:50 p.m. — The Long Light", body: "A five-minute instrumental with one electric guitar. Nobody speaks. The group chat stays silent out of respect." },
      { title: "8:15 p.m. — The Last of the Light", body: "Fictional closer with a chorus that sounds like a memory you haven't made yet. Demo content." },
    ],
  },
  {
    title: "Signs You've Been on the Same App Too Long",
    description: "A three-slide diagnostic. No shame — just recognition.",
    categorySlug: "tech",
    authorIndex: 7,
    cover: "micro-phone.jpg",
    days: 6,
    slides: [
      { title: "The Reflexes", body: "You double-tap real photographs. You have tried to 'save draft' in a conversation. Your thumb knows the algorithm better than the engineers." },
      { title: "The Vocabulary", body: "You say 'that's so on-brand' about people. You have referred to a friend as 'content'. You know what your Posting Voice sounds like." },
      { title: "The Cure", body: "There is no cure. There is only the weekend, and the garden, and the remembering. Fictional — demo content, written from experience." },
    ],
  },
  {
    title: "Café Ranking: The Unhinged Criteria",
    description: "We ranked fictional cafés by things no guide will tell you.",
    categorySlug: "lifestyle",
    authorIndex: 7,
    cover: "micro-camera.jpg",
    days: 8,
    slides: [
      { title: "Outlet Visibility", body: "The sacred metric. A café with visible outlets is a café that wants you there. A café with outlets behind the counter is a café that does not." },
      { title: "The Music Test", body: "Loud enough to feel private, quiet enough to think. If the playlist is 'curated for vibes' — bonus points. If it's the radio: leave." },
      { title: "The Third Strike", body: "Napkins that disintegrate. Cups that burn your hand. The barista who judges your order. Every café gets three strikes before the blacklist. Fictional — demo content." },
    ],
  },
  {
    title: "The 2 a.m. Snack Tier List",
    description: "An exhaustive, scientific ranking of late-night options.",
    categorySlug: "lifestyle",
    authorIndex: 4,
    cover: "micro-arcade.jpg",
    days: 11,
    slides: [
      { title: "S-Tier: The Toast", body: "Buttered. Salted. Two minutes. It cannot be beaten at 2 a.m. It was not designed to be beaten at 2 a.m." },
      { title: "A-Tier: The Cereal", body: "Any cereal. The milk must be cold. This is not negotiable; it is physics." },
      { title: "B-Tier: The Crisps Sandwich", body: "Crisps. Between bread. Created by someone at their lowest and defended by them at their proudest." },
      { title: "C-Tier: The 'Just Water'", body: "You are not hungry. You are tired. But the water is cold and the night is long. Respectable. Demo content." },
    ],
  },
  {
    title: "Plot Twists We're Still Not Over",
    description: "Fictional shows, fictional twists, real feelings.",
    categorySlug: "entertainment",
    authorIndex: 6,
    cover: "cover-cinema.jpg",
    days: 13,
    slides: [
      { title: "The Season Finale", body: "The character everyone trusted did the thing. The thing cannot be unnamed in our group chat. We use code words now." },
      { title: "The Reverse", body: "It wasn't the villain. It was the structure itself. The show lied to us beautifully and we thanked it." },
      { title: "The Quiet One", body: "Not a twist — a reveal that recontextualized a hug from episode two. The fandom's reaction was a legal proceeding. Demo content." },
    ],
  },
  {
    title: "Concert Essentials: The Pockets Audit",
    description: "What's actually in our pockets at a show, ranked by necessity.",
    categorySlug: "music",
    authorIndex: 7,
    cover: "micro-festival.jpg",
    days: 15,
    slides: [
      { title: "Essential: The Earplugs", body: "The newest essential. High-fidelity ones. Your future self at 4 p.m. the next day says thank you." },
      { title: "Essential: The Backup Battery", body: "5,000 mAh minimum. The group chat must find you at the meeting point. This is the law." },
      { title: "Optional: The Marker", body: "For the sign. There is always a sign. The sign will make the artist laugh or it will not be posted." },
      { title: "Non-Essential: The Jacket", body: "You will not need it. You will carry it all night. You will bring it again next time. Demo content." },
    ],
  },
];

// ---------------------------------------------------------------------------
// quizzes — Playground (fictional)
// ---------------------------------------------------------------------------

interface QuizSeed {
  title: string;
  description: string;
  kind: "PERSONALITY" | "KNOWLEDGE";
  cover: string;
  days: number;
  featured?: boolean;
  results: Array<{ key: string; title: string; description: string; minScore?: number; image?: string }>;
  questions: Array<{ prompt: string; answers: Array<{ text: string; resultKey?: string; isCorrect?: boolean }> }>;
}

const QUIZZES: QuizSeed[] = [
  {
    title: "Which Internet Personality Matches Your Vibe?",
    description: "Answer five extremely scientific questions and receive your official BUZZROOM online aura assignment.",
    kind: "PERSONALITY",
    cover: "cover-creator.jpg",
    days: 3,
    featured: true,
    results: [
      { key: "archivist", title: "The Meme Archivist", description: "You remember every format since 2016 and where it went wrong. Your camera roll is a museum. People come to YOU when a reference goes stale.", image: "micro-phone.jpg" },
      { key: "maincharacter", title: "The Main Character", description: "Your life is a serialized show and your friends are the supporting cast. You narrate your own walks. The algorithm loves you and fears you.", image: "micro-camera.jpg" },
      { key: "curator", title: "The Chill Curator", description: "Your playlist transitions are studied by professionals. You post twice a year and both posts go hard. Energy: low volume, high taste.", image: "event-headphones.jpg" },
      { key: "gremlin", title: "The Chaos Gremlin", description: "You comment things that make 400 people block you and 4,000 people follow you. The group chat has a dedicated channel for your messages. Unbothered. Moisturized. Online.", image: "micro-arcade.jpg" },
    ],
    questions: [
      { prompt: "It's 2 a.m. What are you actually doing?", answers: [
        { text: "Scrolling a 47-part lore thread", resultKey: "archivist" },
        { text: "Posting my third story of the night", resultKey: "maincharacter" },
        { text: "Curating the perfect night playlist", resultKey: "curator" },
        { text: "Replying 'who asked' to a brand account", resultKey: "gremlin" },
      ] },
      { prompt: "Your camera roll is mostly…", answers: [
        { text: "Screenshots of things that stopped existing", resultKey: "archivist" },
        { text: "Selfies with unreasonably good lighting", resultKey: "maincharacter" },
        { text: "Aesthetic pics for future posts", resultKey: "curator" },
        { text: "Evidence. Of what? Unclear.", resultKey: "gremlin" },
      ] },
      { prompt: "Pick a group chat role:", answers: [
        { text: "The one who drops rare links", resultKey: "archivist" },
        { text: "The one who starts the plans", resultKey: "maincharacter" },
        { text: "The one who fixes everyone's music", resultKey: "curator" },
        { text: "The one who gets muted", resultKey: "gremlin" },
      ] },
      { prompt: "A trend goes viral. You…", answers: [
        { text: "Know it did this in 2019", resultKey: "archivist" },
        { text: "Do it better than everyone", resultKey: "maincharacter" },
        { text: "Wait for the hype to cool, then post mine", resultKey: "curator" },
        { text: "Make the cursed version", resultKey: "gremlin" },
      ] },
      { prompt: "Your ideal follower count:", answers: [
        { text: "Small circle who GET it", resultKey: "archivist" },
        { text: "Big enough for a documentary", resultKey: "maincharacter" },
        { text: "Silent lurkers, elite ratio", resultKey: "curator" },
        { text: "Number irrelevant. Impact maximum.", resultKey: "gremlin" },
      ] },
    ],
  },
  {
    title: "How Well Do You Know Pop Culture?",
    description: "Five fictional questions about the fictional cultural moments BUZZROOM covered this year. No googling.",
    kind: "KNOWLEDGE",
    cover: "cover-cinema.jpg",
    days: 5,
    results: [
      { key: "superfan", title: "Certified Superfan", description: "You have receipts. You remember quotes, dates and outfit details. BUZZROOM editors would hire you. Fictional trivia champion.", minScore: 5, image: "micro-stage.jpg" },
      { key: "solid", title: "Solid Fan", description: "You know the big moments and most of the deep cuts. Respectable. Your group chat trusts your takes.", minScore: 3, image: "cover-cinema.jpg" },
      { key: "casual", title: "Casual Scroller", description: "You catch the highlights between meetings. Half right is still a personality trait. The algorithm carries you gently.", minScore: 1, image: "micro-phone.jpg" },
      { key: "grass", title: "Go Touch Grass", description: "You were offline this year and honestly? Healthy. Iconic, even. Read our annual recap and come back stronger.", minScore: 0, image: "micro-camera.jpg" },
    ],
    questions: [
      { prompt: "Which collective staged the no-lineup festival BUZZROOM covered?", answers: [
        { text: "ORBIT", isCorrect: true },
        { text: "SIGNAL" },
        { text: "ECHO" },
        { text: "The Coordinates" },
      ] },
      { prompt: "In our fictional data, what is the most common 'warm blanket' show format?", answers: [
        { text: "The classic sitcom rerun", isCorrect: true },
        { text: "True crime docs" },
        { text: "Cooking competitions" },
        { text: "Prestige dramas" },
      ] },
      { prompt: "What replaced the sneaker raffle, according to BUZZROOM?", answers: [
        { text: "Membership passes and open restocks", isCorrect: true },
        { text: "Bigger raffles" },
        { text: "Bots with better UX" },
        { text: "Mystery boxes" },
      ] },
      { prompt: "Which metric do fictional labels value most for scouting?", answers: [
        { text: "Completion rate — fully heard, not just played", isCorrect: true },
        { text: "Total view count" },
        { text: "Follower growth" },
        { text: "Radio spins" },
      ] },
      { prompt: "What is the real product of an esports arena, per our report?", answers: [
        { text: "The crowd itself", isCorrect: true },
        { text: "The broadcast rights" },
        { text: "The merch drop" },
        { text: "The highlight reel" },
      ] },
    ],
  },
  {
    title: "Which Movie Universe Belongs To You?",
    description: "Five choices between impossible things. Receive the fictional universe where you secretly belong.",
    kind: "PERSONALITY",
    cover: "cover-ai.jpg",
    days: 8,
    results: [
      { key: "cyber", title: "The Neon Cyber City", description: "Rain-slick streets, holographic billboards, a jacket with too many zippers. You thrive on noise, night markets and mild existential dread. Your universe has a soundtrack and it slaps.", image: "cover-ai.jpg" },
      { key: "cozy", title: "The Cozy Fantasy Realm", description: "Small village, big library, one (1) friendly dragon. You value warm bread, handwritten maps and quests that end before dinner. Low stakes, high comfort.", image: "cover-interior.jpg" },
      { key: "blockbuster", title: "The Blockbuster Action World", description: "Everything explodes in slow motion and somehow your hair stays perfect. You make decisions at 140 BPM and the camera always finds your best angle.", image: "cover-basketball.jpg" },
      { key: "indie", title: "The Indie Coming-of-Age Town", description: "One diner, one summer, one mixtape. Your universe is filmed at golden hour and scored by a band nobody has heard of yet. Every feeling gets a montage.", image: "cover-skate.jpg" },
    ],
    questions: [
      { prompt: "Pick your ride:", answers: [
        { text: "Hoverbike with illegal mods", resultKey: "cyber" },
        { text: "A bicycle that also flies, quietly", resultKey: "cozy" },
        { text: "A car that is definitely rigged to explode", resultKey: "blockbuster" },
        { text: "A skateboard, obviously", resultKey: "indie" },
      ] },
      { prompt: "Your soundtrack:", answers: [
        { text: "Synthwave at unsafe volumes", resultKey: "cyber" },
        { text: "Harp, lute, gentle drums", resultKey: "cozy" },
        { text: "Orchestral hits every 11 seconds", resultKey: "blockbuster" },
        { text: "Bedroom pop and passing traffic", resultKey: "indie" },
      ] },
      { prompt: "Your defining trait:", answers: [
        { text: "Too curious for my own safety", resultKey: "cyber" },
        { text: "Unreasonably good with animals", resultKey: "cozy" },
        { text: "Main character in the chase scene", resultKey: "blockbuster" },
        { text: "Feelings, beautifully lit", resultKey: "indie" },
      ] },
      { prompt: "Choose a plot:", answers: [
        { text: "Uncover who is glitching the city", resultKey: "cyber" },
        { text: "Return a lost ring to a mountain (gently)", resultKey: "cozy" },
        { text: "Stop the heist by driving very fast", resultKey: "blockbuster" },
        { text: "Survive one perfect summer", resultKey: "indie" },
      ] },
      { prompt: "Your ending:", answers: [
        { text: "Ambiguous, with a sequel hook", resultKey: "cyber" },
        { text: "A festival, everyone invited", resultKey: "cozy" },
        { text: "Explosion, walking away in slow-mo", resultKey: "blockbuster" },
        { text: "Train window, soft smile, credits", resultKey: "indie" },
      ] },
    ],
  },
  // ---- v3 expansion — reaching the required quiz count ----
  {
    title: "What's Your Playlist Personality?",
    description: "Five questions about how you actually listen. Receive your official playlist archetype.",
    kind: "PERSONALITY",
    cover: "event-headphones.jpg",
    days: 2,
    featured: true,
    results: [
      { key: "architect", title: "The Playlist Architect", description: "Your playlists have arcs. Intros, movements, outros. You've reordered a playlist 14 times and it was worth it. Nobody skips your transitions.", image: "event-headphones.jpg" },
      { key: "chaos", title: "The Chaos Shuffle", description: "One playlist, 400 songs, no order, no mercy. House music into folk ballads into a podcast snippet. Your shuffle has no victims, only survivors.", image: "micro-arcade.jpg" },
      { key: "keeper", title: "The Season Keeper", description: "You make a playlist every season like a crop rotation. September is a different person from June. Your archive is a diary.", image: "cover-interior.jpg" },
      { key: "single", title: "The One-Song Devotee", description: "You found your song. You play it 200 times. You feel nothing and everything. The artist knows you by heart count alone.", image: "micro-stage.jpg" },
    ],
    questions: [
      { prompt: "A new playlist starts with…", answers: [
        { text: "A deliberate opener that sets the theme", resultKey: "architect" },
        { text: "Whatever loaded first", resultKey: "chaos" },
        { text: "This month's mood, tracked like weather", resultKey: "keeper" },
        { text: "The same song as last time", resultKey: "single" },
      ] },
      { prompt: "Someone skips YOUR song. You…", answers: [
        { text: "Feel the arc collapse", resultKey: "architect" },
        { text: "Respect the chaos", resultKey: "chaos" },
        { text: "Accept — seasons change people", resultKey: "keeper" },
        { text: "Consider ending the friendship", resultKey: "single" },
      ] },
      { prompt: "Your ideal playlist length:", answers: [
        { text: "45 minutes. One perfect arc.", resultKey: "architect" },
        { text: "14 hours. A life.", resultKey: "chaos" },
        { text: "Whatever the season demands", resultKey: "keeper" },
        { text: "One song on loop is also a playlist", resultKey: "single" },
      ] },
      { prompt: "You share a playlist when…", answers: [
        { text: "The order is perfect. Only then.", resultKey: "architect" },
        { text: "Someone asks. Or doesn't.", resultKey: "chaos" },
        { text: "The season changes", resultKey: "keeper" },
        { text: "They need to hear THE song", resultKey: "single" },
      ] },
      { prompt: "The song ends. You…", answers: [
        { text: "Hear the transition land perfectly", resultKey: "architect" },
        { text: "Already shuffled to something unhinged", resultKey: "chaos" },
        { text: "Note the season is ending", resultKey: "keeper" },
        { text: "Play it again", resultKey: "single" },
      ] },
    ],
  },
  {
    title: "Which Aesthetic Are You?",
    description: "Five impossible style choices reveal your true aesthetic alignment.",
    kind: "PERSONALITY",
    cover: "cover-street.jpg",
    days: 4,
    results: [
      { key: "vintage", title: "Vintage Archive", description: "Film grain, cardigans, handwritten notes. You dress like a 1974 photograph of a person who reads. Comfortable, intentional, immune to trends.", image: "cover-vinyl.jpg" },
      { key: "neon", title: "Neon Streetwear", description: "One loud piece per outfit and the confidence of a streetlamp. You look like the city at night and you know it.", image: "cover-fashion.jpg" },
      { key: "minimal", title: "Quiet Minimal", description: "Three colors, one silhouette, zero logos. Your outfit is a well-structured sentence. People ask where it's from. It's from restraint.", image: "cover-interior.jpg" },
      { key: "sport", title: "Sport Core", description: "Track pants as tailoring. Sneakers rotated like seasons. You look fast even standing still — especially standing still.", image: "cover-running.jpg" },
    ],
    questions: [
      { prompt: "Pick a color palette:", answers: [
        { text: "Faded warm tones, like old photos", resultKey: "vintage" },
        { text: "One neon against all black", resultKey: "neon" },
        { text: "Cream, navy, exactly one accent", resultKey: "minimal" },
        { text: "Team colors, always", resultKey: "sport" },
      ] },
      { prompt: "Your footwear of choice:", answers: [
        { text: "Broken-in leather boots", resultKey: "vintage" },
        { text: "Chunky silhouettes, loud soles", resultKey: "neon" },
        { text: "Clean minimal sneakers", resultKey: "minimal" },
        { text: "Performance anything", resultKey: "sport" },
      ] },
      { prompt: "Your bag contains…", answers: [
        { text: "A film camera and a paperback", resultKey: "vintage" },
        { text: "Backup rings and earrings", resultKey: "neon" },
        { text: "Exactly what is needed, nothing more", resultKey: "minimal" },
        { text: "A shaker and a playlist", resultKey: "sport" },
      ] },
      { prompt: "Pick a weekend:", answers: [
        { text: "Flea markets and archives", resultKey: "vintage" },
        { text: "Night market and rooftop", resultKey: "neon" },
        { text: "One exhibition, one long lunch", resultKey: "minimal" },
        { text: "Morning run, evening game", resultKey: "sport" },
      ] },
      { prompt: "Your style rule:", answers: [
        { text: "Clothes should look lived-in", resultKey: "vintage" },
        { text: "If it doesn't get noticed, why wear it", resultKey: "neon" },
        { text: "You should notice the person, not the clothes", resultKey: "minimal" },
        { text: "Dress for the workout you're about to skip", resultKey: "sport" },
      ] },
    ],
  },
  {
    title: "BUZZROOM Trivia: The Internet Edition",
    description: "Five fictional questions about the internet's greatest moments. Our own lore, tested.",
    kind: "KNOWLEDGE",
    cover: "micro-phone.jpg",
    days: 6,
    results: [
      { key: "historian", title: "Internet Historian", description: "You know the lore, the dates and the origin stories. The archive lives in you. BUZZROOM salutes you.", minScore: 5, image: "micro-phone.jpg" },
      { key: "native", title: "Certified Internet Native", description: "Strong fundamentals with a few gaps. You'll be citing this quiz in a group chat within the hour.", minScore: 3, image: "micro-arcade.jpg" },
      { key: "tourist", title: "Digital Tourist", description: "You know the highlights. The deep lore eludes you — for now. The archive is open to all.", minScore: 1, image: "micro-stage.jpg" },
      { key: "grass", title: "Just Got Here", description: "You touched grass so much the lawn knows your name. Healthy! Suspicious! Welcome anyway.", minScore: 0, image: "micro-camera.jpg" },
    ],
    questions: [
      { prompt: "What is the first video ever uploaded to YouTube?", answers: [
        { text: "\"Me at the zoo\" by jawed", isCorrect: true },
        { text: "Charlie biting a finger" },
        { text: "Rick Astley's comeback" },
        { text: "A cat playing piano" },
      ] },
      { prompt: "Which is the most-liked TikTok of all time?", answers: [
        { text: "Bella Poarch's M to the B lip sync", isCorrect: true },
        { text: "Khaby Lame pointing at things" },
        { text: "Zach King's broomstick" },
        { text: "A cat named Jiff" },
      ] },
      { prompt: "The most-liked Instagram post ever is…", answers: [
        { text: "Messi lifting the World Cup", isCorrect: true },
        { text: "An egg", isCorrect: false },
        { text: "Kylie Jenner's announcement" },
        { text: "A sunset reel" },
      ] },
      { prompt: "Rickrolling became a meme because of…", answers: [
        { text: "Never Gonna Give You Up bait-and-switch links", isCorrect: true },
        { text: "A dance trend" },
        { text: "A Super Bowl ad" },
        { text: "A remix album" },
      ] },
      { prompt: "Zach King's most-viewed TikTok features…", answers: [
        { text: "A broomstick that's secretly a skateboard", isCorrect: true },
        { text: "A glass that's secretly a cake" },
        { text: "The best hiding spot ever" },
        { text: "A Hogwarts rejection letter" },
      ] },
    ],
  },
  {
    title: "Which Streaming Show Should You Binge Tonight?",
    description: "Five choices between fictional shows. Receive your destiny queue.",
    kind: "PERSONALITY",
    cover: "cover-cinema.jpg",
    days: 9,
    results: [
      { key: "mystery", title: "The Slow-Burn Mystery", description: "Eight episodes, one question, zero shortcuts. You'll pause, theorize, text your group chat a diagram. Tonight you sleep at 2 a.m. and it's worth it.", image: "cover-ai.jpg" },
      { key: "comfort", title: "The Comfort Sitcom", description: "The one you've seen 12 times. Laughter track as weighted blanket. Tonight is not for new things. Tonight is for the known.", image: "cover-cinema.jpg" },
      { key: "epic", title: "The High-Fantasy Epic", description: "Maps, prophecies, seven nations and a season finale that requires a week of recovery. Clear your schedule. Both evenings.", image: "cover-nightcity.jpg" },
      { key: "reality", title: "The Competition Reality", description: "Real people, one prize, structured chaos. You'll develop parasocial grudges by episode four and defend them by six.", image: "cover-gaming.jpg" },
    ],
    questions: [
      { prompt: "Pick a runtime:", answers: [
        { text: "50 minutes of plot, every second", resultKey: "mystery" },
        { text: "22 minutes of familiar laughing", resultKey: "comfort" },
        { text: "60 minutes of world-building", resultKey: "epic" },
        { text: "45 minutes of structured chaos", resultKey: "reality" },
      ] },
      { prompt: "Your snack logistics:", answers: [
        { text: "Prepared before episode one. No breaks.", resultKey: "mystery" },
        { text: "The usual bowl. The usual seat.", resultKey: "comfort" },
        { text: "Feast — it's an event", resultKey: "epic" },
        { text: "Whatever, back in five minutes", resultKey: "reality" },
      ] },
      { prompt: "Group chat during watching:", answers: [
        { text: "Muted.Spoilers are sacred.", resultKey: "mystery" },
        { text: "You quote lines in real time", resultKey: "comfort" },
        { text: "Live reactions with timestamps", resultKey: "epic" },
        { text: "It IS the group chat topic", resultKey: "reality" },
      ] },
      { prompt: "Choose a cliffhanger:", answers: [
        { text: "One clue, revealed in silence", resultKey: "mystery" },
        { text: "The door opens — it's the pizza guy", resultKey: "comfort" },
        { text: "Two armies, one dragon, screen cuts", resultKey: "epic" },
        { text: "The underdog just got eliminated", resultKey: "reality" },
      ] },
      { prompt: "Tomorrow morning, you…", answers: [
        { text: "Start a theory thread", resultKey: "mystery" },
        { text: "Quote the classics", resultKey: "comfort" },
        { text: "Reread the lore wiki", resultKey: "epic" },
        { text: "Watch the reunion special", resultKey: "reality" },
      ] },
    ],
  },
  {
    title: "How Online Are You, Really?",
    description: "Five honest questions. Numbers do not lie. (These are fictional numbers.)",
    kind: "KNOWLEDGE",
    cover: "cover-creator.jpg",
    days: 12,
    results: [
      { key: "terminal", title: "Terminally Online", description: "You ARE the discourse. You knew the meme in its larval stage. Please stay hydrated — the timeline needs you, but your spine does too.", minScore: 5, image: "micro-phone.jpg" },
      { key: "fluent", title: "Fluent Scroller", description: "You know the formats, the rules, the etiquette. Online fluency without the aching thumbs. Balanced. Respected.", minScore: 3, image: "micro-arcade.jpg" },
      { key: "casual", title: "Weekend Tourist", description: "You browse when the weather's bad. The trends reach you eventually, through a friend, with commentary.", minScore: 1, image: "micro-camera.jpg" },
      { key: "mythical", title: "The Mythical Toucher of Grass", description: "You were outside for ALL of it. The sun? The birds? Incredible. This quiz was your one look inside the walls.", minScore: 0, image: "cover-running.jpg" },
    ],
    questions: [
      { prompt: "A meme goes viral. You saw it…", answers: [
        { text: "In its first hour, in a small forum", isCorrect: true },
        { text: "The next morning, on the timeline" },
        { text: "A week later, sent by a friend" },
        { text: "In this quiz" },
      ] },
      { prompt: "Your camera roll screenshots are mostly…", answers: [
        { text: "Lore receipts, saved for arguments", isCorrect: true },
        { text: "Recipes and outfit inspo" },
        { text: "Directions and confirmations" },
        { text: "What's a screenshot" },
      ] },
      { prompt: "You learn breaking news…", answers: [
        { text: "From a 12-view post by a niche account", isCorrect: true },
        { text: "From the big aggregator accounts" },
        { text: "From actual news sites, like a Victorian" },
        { text: "When a family member calls" },
      ] },
      { prompt: "Your emoji keyboard usage is…", answers: [
        { text: "Emoji, kaomoji and reaction images in rotation", isCorrect: true },
        { text: "Standard set, used fluently" },
        { text: "Thumbs up and heart, mostly" },
        { text: "Full stops, respectfully" },
      ] },
      { prompt: "The group chat pings at 3 a.m. You…", answers: [
        { text: "Are the one who pinged", isCorrect: true },
        { text: "Read it, decide morning-you can handle it" },
        { text: "Phone is on Do Not Disturb, as nature intended" },
        { text: "Asleep — wait, what group chat?" },
      ] },
    ],
  },
];

// ---------------------------------------------------------------------------
// events — What's On (fictional)
// ---------------------------------------------------------------------------

interface EventSeed {
  title: string;
  description: string;
  kind: "CONCERT" | "FESTIVAL" | "MOVIE" | "CULTURAL" | "OTHER";
  cover: string;
  inDays: number;
  durationHours: number;
  venue: string;
  location: string;
  ticketUrl?: string;
  featured?: boolean;
}

const EVENTS: EventSeed[] = [
  {
    title: "Neon Skyline Festival 2027",
    description: "Three stages, forty artists and the largest coordinated lightstick ocean on the fictional West Coast. BUZZROOM will be in the pit — say hi if your wristband is purple.",
    kind: "FESTIVAL",
    cover: "event-flags.jpg",
    inDays: 41,
    durationHours: 72,
    venue: "Meadowlands Park",
    location: "Jersey City, NJ",
    ticketUrl: "https://tickets.buzzroom.test/neon-skyline",
    featured: true,
  },
  {
    title: "Midnight Circuit Tour — Opening Night",
    description: "The fictional synth collective ORBIT kicks off its tour with a warehouse set that starts at 11:58 p.m. and ends when the sun argues back.",
    kind: "CONCERT",
    cover: "event-arena.jpg",
    inDays: 25,
    durationHours: 5,
    venue: "Dock 7 Warehouse",
    location: "Brooklyn, NY",
    ticketUrl: "https://tickets.buzzroom.test/midnight-circuit",
  },
  {
    title: "Premiere Night: 'Fictional Hearts'",
    description: "The indie rom-com your feed has been quoting since the trailer. Red carpet from 6 p.m., premiere at 8, unhinged group-chat reactions immediately after.",
    kind: "MOVIE",
    cover: "event-lights.jpg",
    inDays: 18,
    durationHours: 4,
    venue: "The Grand Cinema",
    location: "Los Angeles, CA",
    ticketUrl: "https://tickets.buzzroom.test/fictional-hearts",
  },
  {
    title: "Analog Dreams Vinyl Fair",
    description: "Sixty crates, four listening bars, one pressing plant doing live demos. Bring a tote bag and your strongest crate-digging elbows.",
    kind: "CULTURAL",
    cover: "event-guitar.jpg",
    inDays: 33,
    durationHours: 9,
    venue: "Old Mill Hall",
    location: "Portland, OR",
  },
  {
    title: "Retro Arcade Championship: Finals",
    description: "Sixteen finalists, three cabinets, one mysterious joystick legend from 1998. The bracket is fictional; the nerves are real.",
    kind: "OTHER",
    cover: "micro-arcade.jpg",
    inDays: 12,
    durationHours: 6,
    venue: "Neon Lane Arcade",
    location: "Austin, TX",
    ticketUrl: "https://tickets.buzzroom.test/arcade-finals",
  },
  // ---- v3 expansion — reaching the required event count ----
  {
    title: "Sunrise Sessions: Rooftop Acoustic Series",
    description: "Four fictional artists, one rooftop, zero electricity. Doors at 5:30 a.m. sharp — the sunrise is the headliner.",
    kind: "CONCERT",
    cover: "event-guitar.jpg",
    inDays: 9,
    durationHours: 3,
    venue: "The Terrace, Hotel Aurelia",
    location: "Lisbon, Portugal",
    ticketUrl: "https://tickets.buzzroom.test/sunrise-sessions",
  },
  {
    title: "Street Food Cinema: Open-Air Classics",
    description: "Twelve food trucks, one 1970s classic on a 20-meter screen, zero chairs. Bring a blanket; the curb is the venue.",
    kind: "MOVIE",
    cover: "event-flags.jpg",
    inDays: 20,
    durationHours: 5,
    venue: "Riverside Lot 4",
    location: "Rotterdam, Netherlands",
    ticketUrl: "https://tickets.buzzroom.test/street-food-cinema",
  },
  {
    title: "The Zine Fair: Print Is Not Dead Edition",
    description: "Sixty tables of photocopied culture. Swap meet rules apply: one zine for one zine, haggling encouraged, laptops banned.",
    kind: "CULTURAL",
    cover: "micro-arcade.jpg",
    inDays: 27,
    durationHours: 8,
    venue: "Old Print Hall",
    location: "Berlin, Germany",
  },
  {
    title: "The Midnight Half Marathon",
    description: "21.1 kilometers through the city at midnight, floodlit course, dumpling station at kilometer 15. The finish-line party is legendary and fictional.",
    kind: "OTHER",
    cover: "cover-track.jpg",
    inDays: 35,
    durationHours: 6,
    venue: "Grand Avenue Start Line",
    location: "Seoul, South Korea",
    ticketUrl: "https://tickets.buzzroom.test/midnight-half",
    featured: true,
  },
  {
    title: "Analog Camera Swap & Learn",
    description: "Bring a camera, leave with a different camera and three new skills. Film donated by a fictional lab that misses the smell of developer.",
    kind: "CULTURAL",
    cover: "cover-nightcity.jpg",
    inDays: 42,
    durationHours: 5,
    venue: "Community Darkroom 12",
    location: "Chicago, IL",
  },
];

// ---------------------------------------------------------------------------
// videos — Watch This (fictional editorial, real demo embeds)
// ---------------------------------------------------------------------------

interface VideoSeed {
  title: string;
  description: string;
  categorySlug?: string;
  youtubeId?: string;
  externalUrl?: string;
  thumbnail: string;
  days: number;
  featured?: boolean;
}

// ---------------------------------------------------------------------------
// SOCIAL BUZZ — verified real entries (spec 3/4/5)
// Every URL below was verified via official sources before seeding:
//  - YouTube via the official oEmbed API (title + channel + thumbnail confirmed)
//  - TikTok video URLs confirmed across multiple independent published sources
//  - Instagram post URLs confirmed via published reporting
// ---------------------------------------------------------------------------

interface SocialSeed {
  platform: "YOUTUBE" | "TIKTOK" | "INSTAGRAM";
  title: string;
  creatorName: string;
  creatorHandle: string;
  profileUrl: string;
  contentUrl: string;
  caption?: string;
  contentType: "VIDEO" | "REEL" | "CAROUSEL" | "IMAGE";
  durationLabel?: string;
  categorySlug?: string;
  isFeatured?: boolean;
  displayOrder: number;
}

const SOCIAL_POSTS: SocialSeed[] = [
  // ---- YOUTUBE (5) — verified via https://www.youtube.com/oembed ----
  {
    platform: "YOUTUBE",
    title: "Me at the zoo",
    creatorName: "jawed",
    creatorHandle: "@jawed",
    profileUrl: "https://www.youtube.com/@jawed",
    contentUrl: "https://www.youtube.com/watch?v=jNQXAC9IVRw",
    caption: "The very first video ever uploaded to YouTube — 19 seconds that started the whole thing.",
    contentType: "VIDEO",
    durationLabel: "0:19",
    categorySlug: "tech",
    isFeatured: true,
    displayOrder: 1,
  },
  {
    platform: "YOUTUBE",
    title: "PSY - GANGNAM STYLE(강남스타일) M/V",
    creatorName: "officialpsy",
    creatorHandle: "@officialpsy",
    profileUrl: "https://www.youtube.com/@officialpsy",
    contentUrl: "https://www.youtube.com/watch?v=9bZkp7q19f0",
    caption: "The video that broke YouTube's view counter — and made history doing it.",
    contentType: "VIDEO",
    durationLabel: "4:13",
    categorySlug: "music",
    displayOrder: 2,
  },
  {
    platform: "YOUTUBE",
    title: "Luis Fonsi - Despacito ft. Daddy Yankee",
    creatorName: "LuisFonsiVEVO",
    creatorHandle: "@LuisFonsiVEVO",
    profileUrl: "https://www.youtube.com/@LuisFonsiVEVO",
    contentUrl: "https://www.youtube.com/watch?v=kJQP7kiw5Fk",
    caption: "One of the most-watched videos in the platform's history.",
    contentType: "VIDEO",
    durationLabel: "4:42",
    categorySlug: "music",
    displayOrder: 3,
  },
  {
    platform: "YOUTUBE",
    title: "Charlie bit my finger - again !",
    creatorName: "HDCYT",
    creatorHandle: "@HDCYT",
    profileUrl: "https://www.youtube.com/@HDCYT",
    contentUrl: "https://www.youtube.com/watch?v=_OBlgSz8sSM",
    caption: "The original viral family moment — a precursor to everything the feed became.",
    contentType: "VIDEO",
    durationLabel: "0:56",
    categorySlug: "culture",
    displayOrder: 4,
  },
  {
    platform: "YOUTUBE",
    title: "Rick Astley - Never Gonna Give You Up (Official Video) (4K Remaster)",
    creatorName: "Rick Astley",
    creatorHandle: "@RickAstleyYT",
    profileUrl: "https://www.youtube.com/@RickAstleyYT",
    contentUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    caption: "You already know what this is. The internet's favorite bait-and-switch, in 4K.",
    contentType: "VIDEO",
    durationLabel: "3:33",
    categorySlug: "music",
    displayOrder: 5,
  },
  // ---- TIKTOK (5) — URLs verified across multiple published sources ----
  {
    platform: "TIKTOK",
    title: "The Harry Potter broomstick illusion",
    creatorName: "Zach King",
    creatorHandle: "@zachking",
    profileUrl: "https://www.tiktok.com/@zachking",
    contentUrl: "https://www.tiktok.com/@zachking/video/6768504823336815877",
    caption: "They rejected my application to Hogwarts but I still found a way to be a wizard. 🧹 #illusion #magic #harrypotter",
    contentType: "VIDEO",
    categorySlug: "gaming",
    isFeatured: true,
    displayOrder: 1,
  },
  {
    platform: "TIKTOK",
    title: "Cm on bro #learnfromkhaby",
    creatorName: "Khaby Lame",
    creatorHandle: "@khaby.lame",
    profileUrl: "https://www.tiktok.com/@khaby.lame",
    contentUrl: "https://www.tiktok.com/@khaby.lame/video/6979606181463526661",
    caption: "Cm on bro!! #learnfromkhaby #learnwithtiktok #imparacontiktok #khabylame",
    contentType: "VIDEO",
    categorySlug: "culture",
    displayOrder: 2,
  },
  {
    platform: "TIKTOK",
    title: "M to the B — the most-liked TikTok ever",
    creatorName: "Bella Poarch",
    creatorHandle: "@bellapoarch",
    profileUrl: "https://www.tiktok.com/@bellapoarch",
    contentUrl: "https://www.tiktok.com/@bellapoarch/video/6862153058223197445",
    caption: "To the bees #fyp — the lip sync that broke every record on the platform.",
    contentType: "VIDEO",
    categorySlug: "entertainment",
    displayOrder: 3,
  },
  {
    platform: "TIKTOK",
    title: "The best hiding spot ever",
    creatorName: "Zach King",
    creatorHandle: "@zachking",
    profileUrl: "https://www.tiktok.com/@zachking",
    contentUrl: "https://www.tiktok.com/@zachking/video/6766278000783658245",
    caption: "This is the best hiding spot ever #hideandseek #magic — over a billion views.",
    contentType: "VIDEO",
    categorySlug: "gaming",
    displayOrder: 4,
  },
  {
    platform: "TIKTOK",
    title: "Brother, you could have invented something more useful",
    creatorName: "Khaby Lame",
    creatorHandle: "@khaby.lame",
    profileUrl: "https://www.tiktok.com/@khaby.lame",
    contentUrl: "https://www.tiktok.com/@khaby.lame/video/7256864848171109658",
    caption: "Brother, you could have invented something more useful. With this, you've really driven me to despair! #learnfromkhaby #comic #comedy",
    contentType: "VIDEO",
    categorySlug: "culture",
    displayOrder: 5,
  },
  // ---- INSTAGRAM (5) — post URLs confirmed via published reporting ----
  {
    platform: "INSTAGRAM",
    title: "The World Record Egg",
    creatorName: "Egg Gang",
    creatorHandle: "@world_record_egg",
    profileUrl: "https://www.instagram.com/world_record_egg/",
    contentUrl: "https://www.instagram.com/p/BsOGulcndj-/",
    caption: "Let's set a world record together and get the most liked post on Instagram. #LikeTheEgg #EggGang",
    contentType: "IMAGE",
    categorySlug: "culture",
    isFeatured: true,
    displayOrder: 1,
  },
  {
    platform: "INSTAGRAM",
    title: "Messi lifts the World Cup",
    creatorName: "Lionel Messi",
    creatorHandle: "@leomessi",
    profileUrl: "https://www.instagram.com/leomessi/",
    contentUrl: "https://www.instagram.com/p/CmUv48DLvxd/",
    caption: "The most-liked post in Instagram history — the trophy lift seen around the world.",
    contentType: "CAROUSEL",
    categorySlug: "sports",
    displayOrder: 2,
  },
  {
    platform: "INSTAGRAM",
    title: "Freestyle football at the waterfall",
    creatorName: "Riswan (Guinness Record Reel)",
    creatorHandle: "@riswan_freestyle",
    profileUrl: "https://www.instagram.com/riswan_freestyle/",
    contentUrl: "https://www.instagram.com/reel/C11yUlVv8qh/",
    caption: "The Guinness-recorded most-viewed Instagram Reel — one kick, one waterfall, 554M views.",
    contentType: "REEL",
    categorySlug: "sports",
    displayOrder: 3,
  },
  {
    platform: "INSTAGRAM",
    title: "Khaby Lame x Sonu Sood collab reel",
    creatorName: "Khaby Lame",
    creatorHandle: "@khaby.lame",
    profileUrl: "https://www.instagram.com/khaby00/",
    contentUrl: "https://www.instagram.com/reel/CmKD87qou3H/",
    caption: "When Sonu's straw steals the spotlight #learnfromkhaby #learnwithinstagram #india",
    contentType: "REEL",
    categorySlug: "entertainment",
    displayOrder: 4,
  },
  {
    platform: "INSTAGRAM",
    title: "The Stormi announcement",
    creatorName: "Kylie Jenner",
    creatorHandle: "@kyliejenner",
    profileUrl: "https://www.instagram.com/kyliejenner/",
    contentUrl: "https://www.instagram.com/p/Be3rTNplCHf",
    caption: "The post that held the most-liked record before the egg came for the crown.",
    contentType: "IMAGE",
    categorySlug: "entertainment",
    displayOrder: 5,
  },
];

const VIDEOS: VideoSeed[] = [
  {
    title: "BUZZROOM Sessions: The 3 A.M. Set",
    description: "Our fictional festival coverage, condensed into one edit: the coordinates drop, the silent thousand and the sunrise that ended it.",
    categorySlug: "music",
    youtubeId: "dQw4w9WgXcQ",
    thumbnail: "watch-lights.jpg",
    days: 1,
    featured: true,
  },
  {
    title: "Inside the Lightstick Orchestra",
    description: "How 40,000 Bluetooth wristbands become one instrument. Shot entirely from inside the fictional arena crowd.",
    categorySlug: "music",
    youtubeId: "9bZkp7q19f0",
    thumbnail: "watch-lights.jpg",
    days: 3,
  },
  {
    title: "Esports Fan Culture, Explained in 8 Minutes",
    description: "The chants, the signs, the walk-outs shot by the crowd. A field guide to the fictional Vortex League finals.",
    categorySlug: "gaming",
    youtubeId: "kJQP7kiw5Fk",
    thumbnail: "cover-gaming.jpg",
    days: 5,
  },
  {
    title: "Street Style: The Post-Drop Season",
    description: "We asked eleven strangers to explain their outfit in one sentence. The sneakerverse delivered.",
    categorySlug: "culture",
    youtubeId: "OPf0YbXqDm0",
    thumbnail: "cover-fashion.jpg",
    days: 6,
  },
  {
    title: "The Rewatch Economy — Video Essay",
    description: "Why comfort TV beat the prestige boom, illustrated with entirely fictional numbers.",
    categorySlug: "entertainment",
    youtubeId: "fJ9rUzIMcZQ",
    thumbnail: "cover-cinema.jpg",
    days: 8,
  },
  {
    title: "Studio Tour: The $140 Kitchen Setup",
    description: "The most-watched production facility of the year, per our creator economy report. One ring light, zero excuses.",
    categorySlug: "entertainment",
    youtubeId: "JGwWNGJdvx8",
    thumbnail: "cover-creator.jpg",
    days: 10,
  },
  {
    title: "POV Reels: Touch Grass Diary",
    description: "Our short-form coverage of going outside. Watch it on TikTok — the comments are the real content.",
    categorySlug: "lifestyle",
    externalUrl: "https://www.tiktok.com/@buzzroom",
    thumbnail: "micro-camera.jpg",
    days: 4,
  },
  {
    title: "Behind the Story: Climate March Field Report",
    description: "How our fictional coverage team moved between the streets and the feed. Extended cut on Instagram.",
    categorySlug: "news",
    externalUrl: "https://www.instagram.com/buzzroom",
    thumbnail: "cover-march.jpg",
    days: 12,
  },
  // ---- v3 expansion — reaching the required video count ----
  {
    title: "How the Group Chat Became a Neighborhood Watch",
    description: "Video companion to our hyperlocal safety report — three blocks, one chat, real results.",
    categorySlug: "news",
    youtubeId: "hT_nvWreIhg",
    thumbnail: "cover-nightcity.jpg",
    days: 2,
  },
  {
    title: "The Water Sommelier Tasting, Uncut",
    description: "Our skeptical panel tries nine fictional pairings blind. The results surprised exactly one editor.",
    categorySlug: "lifestyle",
    youtubeId: "ZbZSe6N_BXs",
    thumbnail: "cover-cafe.jpg",
    days: 4,
  },
];

// ---------------------------------------------------------------------------
// seed runner
// ---------------------------------------------------------------------------

async function main() {
  console.log("Seeding BUZZROOM v2…");

  await prisma.$transaction([
    prisma.quizAttempt.deleteMany(),
    prisma.quizAnswer.deleteMany(),
    prisma.quizQuestion.deleteMany(),
    prisma.quizResult.deleteMany(),
    prisma.quiz.deleteMany(),
    prisma.microblogSlide.deleteMany(),
    prisma.microblog.deleteMany(),
    prisma.event.deleteMany(),
    prisma.video.deleteMany(),
    prisma.socialPost.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.articleTag.deleteMany(),
    prisma.articleRevision.deleteMany(),
    prisma.article.deleteMany(),
    prisma.tag.deleteMany(),
    prisma.category.deleteMany(),
    prisma.author.deleteMany(),
    prisma.user.deleteMany(),
    prisma.mediaAsset.deleteMany(),
    prisma.mediaFolder.deleteMany(),
    prisma.newsletterSubscriber.deleteMany(),
    prisma.contactSubmission.deleteMany(),
    prisma.slideshowSlide.deleteMany(),
    prisma.slideshow.deleteMany(),
    prisma.homepageConfiguration.deleteMany(),
    prisma.siteSetting.deleteMany(),
    prisma.passwordResetToken.deleteMany(),
    prisma.role.deleteMany(),
    prisma.permission.deleteMany(),
  ]);

  // roles + permissions
  console.log("→ roles & permissions");
  for (const [key, description] of Object.entries(PERMISSIONS)) {
    await prisma.permission.create({ data: { key, description } });
  }
  for (const role of Object.keys(ROLE_PERMISSIONS)) {
    await prisma.role.create({
      data: {
        key: role as UserRole,
        label: role.replace("_", " "),
        description: `${role} role`,
        permissions: { connect: ROLE_PERMISSIONS[role as UserRole].map((k) => ({ key: k })) },
      },
    });
  }

  // users
  console.log("→ users");
  const demoUsers = [
    { email: "superadmin@buzzroom.test", name: "Ava Admin", role: "SUPER_ADMIN", password: "Admin!2026" },
    { email: "editor@buzzroom.test", name: "Maya Reyes", role: "EDITOR", password: "Editor!2026" },
    { email: "author@buzzroom.test", name: "Nico Bright", role: "AUTHOR", password: "Author!2026" },
    { email: "contributor@buzzroom.test", name: "Sam Freelance", role: "CONTRIBUTOR", password: "Contributor!2026" },
    { email: "media@buzzroom.test", name: "Ines Media", role: "MEDIA_MANAGER", password: "Media!2026" },
    { email: "admin@buzzroom.test", name: "Omar Ops", role: "ADMIN", password: "Admin!2026" },
  ];
  const users: Record<string, string> = {};
  for (const u of demoUsers) {
    const row = await prisma.user.create({
      data: {
        email: u.email,
        name: u.name,
        role: u.role as UserRole,
        passwordHash: await bcrypt.hash(u.password, 12),
        lastLoginAt: daysAgo(1),
      },
    });
    users[u.email] = row.id;
  }

  // media
  console.log("→ media library");
  const folderEditorial = await prisma.mediaFolder.create({ data: { name: "Editorial", slug: "editorial" } });
  const folderPortraits = await prisma.mediaFolder.create({ data: { name: "Portraits", slug: "portraits" } });
  const folderExperience = await prisma.mediaFolder.create({ data: { name: "Experiences", slug: "experiences" } });

  const coverIds: Record<string, string> = {};
  const avatarIds: Record<string, string> = {};
  for (const file of await fs.readdir(SEED_ARTICLES_DIR)) {
    if (!/\.(jpe?g|png|webp|gif)$/i.test(file)) continue;
    const id = await importSeedImage(SEED_ARTICLES_DIR, file);
    if (id) {
      coverIds[file] = id;
      await prisma.mediaAsset.update({ where: { id }, data: { folderId: folderEditorial.id } });
    }
  }
  for (const file of await fs.readdir(SEED_EXPERIENCE_DIR)) {
    if (!/\.(jpe?g|png|webp)$/i.test(file)) continue;
    const id = await importSeedImage(SEED_EXPERIENCE_DIR, file);
    if (id) {
      coverIds[file] = id;
      await prisma.mediaAsset.update({ where: { id }, data: { folderId: folderExperience.id } });
    }
  }
  for (const file of await fs.readdir(SEED_AVATARS_DIR)) {
    if (!/\.(jpe?g|png|webp)$/i.test(file)) continue;
    const id = await importSeedImage(SEED_AVATARS_DIR, file);
    if (id) {
      avatarIds[file] = id;
      await prisma.mediaAsset.update({ where: { id }, data: { folderId: folderPortraits.id } });
    }
  }

  // categories
  console.log("→ categories");
  const CATEGORY_IMAGES: Record<string, string> = {
    news: "cover-city.jpg",
    tech: "cover-ai.jpg",
    entertainment: "cover-cinema.jpg",
    culture: "cover-fashion.jpg",
    lifestyle: "cover-interior.jpg",
    music: "event-headphones.jpg",
    gaming: "cover-gaming.jpg",
    business: "cover-analytics.jpg",
    sports: "cover-stadium.jpg",
  };
  const categoryIds: Record<string, string> = {};
  for (const c of CATEGORIES) {
    const row = await prisma.category.create({
      data: {
        name: c.name,
        slug: c.slug,
        description: c.description,
        color: c.color,
        displayOrder: c.order,
        seoTitle: c.seoTitle,
        seoDescription: c.seoDescription,
        imageMediaId: coverIds[CATEGORY_IMAGES[c.slug]] ?? null,
      },
    });
    categoryIds[c.slug] = row.id;
  }

  // authors
  console.log("→ authors");
  const authorIds: string[] = [];
  for (const a of AUTHORS) {
    const linkedUserEmail = a.name === "Maya Reyes" ? "editor@buzzroom.test" : a.name === "Nico Bright" ? "author@buzzroom.test" : null;
    const authorBase = {
      name: a.name,
      slug: slugify(a.name),
      email: a.email,
      position: a.position,
      bio: a.bio,
      avatarMediaId: avatarIds[a.avatar] ?? null,
      socials: { twitter: "https://x.com/buzzroom", instagram: "https://instagram.com/buzzroom" },
    };
    const row = await prisma.author.create({ data: authorBase });
    if (linkedUserEmail) {
      await prisma.author.update({ where: { id: row.id }, data: { userId: users[linkedUserEmail] } });
    }
    authorIds.push(row.id);
  }

  // tags
  const tagIds: Record<string, string> = {};
  for (const t of TAGS) {
    const row = await prisma.tag.create({ data: { name: t, slug: slugify(t) } });
    tagIds[t] = row.id;
  }

  // articles
  console.log("→ articles");
  const createdArticles: Array<{ id: string; slug: string; title: string }> = [];
  for (const a of ARTICLES) {
    const publishedAt = daysAgo(a.days);
    const row = await prisma.article.create({
      data: {
        title: a.title,
        slug: slugify(a.title),
        subtitle: a.subtitle,
        excerpt: a.excerpt,
        content: a.content,
        plainText: a.content.replace(/<[^>]+>/g, " "),
        readingTime: Math.max(2, Math.round(a.content.replace(/<[^>]+>/g, " ").split(/\s+/).length / 220)),
        status: "PUBLISHED",
        publishedAt,
        coverMediaId: coverIds[a.image] ?? null,
        coverCaption: a.imageCaption,
        socialMediaId: coverIds[a.image] ?? null,
        seoTitle: a.title.slice(0, 70),
        seoDescription: a.excerpt.slice(0, 200),
        isFeatured: Boolean(a.featured),
        isBreaking: Boolean(a.breaking),
        viewCount: a.views,
        categoryId: categoryIds[a.categorySlug],
        authorId: authorIds[a.authorIndex],
        createdById: users["author@buzzroom.test"],
        updatedById: users["editor@buzzroom.test"],
        updatedContentAt: publishedAt,
        createdAt: daysAgo(a.days + 2),
        updatedAt: publishedAt,
        tags: { create: a.tags.map((t) => ({ tagId: tagIds[t] })).filter((x) => x.tagId) },
      },
    });
    createdArticles.push({ id: row.id, slug: row.slug, title: row.title });
  }

  // scheduled workflow demo
  await prisma.article.create({
    data: {
      title: "The Weekend Preview: Five Events Your Feed Will Talk About Monday",
      slug: "weekend-preview-five-events",
      subtitle: "Our fictional weekend desk scans the signals so your Monday is prepared.",
      excerpt: "A scheduled publishing demo — this article publishes itself automatically via the server-side scheduler.",
      content: p("This article is scheduled to publish automatically — a demonstration of BUZZROOM's server-side scheduling. The scheduler runs inside the Node.js server and does not depend on an open browser."),
      plainText: "A scheduled publishing demo — publishes automatically via the server-side scheduler.",
      readingTime: 1,
      status: "SCHEDULED",
      scheduledAt: daysFromNow(2),
      categoryId: categoryIds["entertainment"],
      authorId: authorIds[4],
      createdById: users["author@buzzroom.test"],
      updatedById: users["editor@buzzroom.test"],
    },
  });

  // workflow demos
  await prisma.article.create({
    data: {
      title: "Draft: The Honest Guide to Quitting Your Feed for a Week",
      slug: "draft-quitting-your-feed",
      subtitle: "A fictional experiment diary — work in progress.",
      excerpt: "Draft status demo article.",
      content: p("This is a DRAFT demo article visible only in the CMS."),
      plainText: "Draft status demo article.",
      readingTime: 1,
      status: "DRAFT",
      categoryId: categoryIds["lifestyle"],
      authorId: authorIds[4],
      createdById: users["author@buzzroom.test"],
      updatedById: users["author@buzzroom.test"],
    },
  });
  await prisma.article.create({
    data: {
      title: "Pending: We Asked Five Chefs About the Tomato Shortage",
      slug: "pending-five-chefs-tomato-shortage",
      subtitle: "Awaiting editorial review — pending review demo.",
      excerpt: "Pending review demo article.",
      content: p("This article is in PENDING_REVIEW status — a demo for the editorial workflow."),
      plainText: "Pending review demo article.",
      readingTime: 1,
      status: "PENDING_REVIEW",
      categoryId: categoryIds["lifestyle"],
      authorId: authorIds[4],
      createdById: users["author@buzzroom.test"],
      updatedById: users["author@buzzroom.test"],
      tags: { create: [{ tagId: tagIds["food"] }] },
    },
  });

  // microblogs
  console.log("→ microblogs");
  const createdMicroblogs: string[] = [];
  for (const m of MICROBLOGS) {
    const publishedAt = daysAgo(m.days);
    const row = await prisma.microblog.create({
      data: {
        title: m.title,
        slug: slugify(m.title),
        description: m.description,
        coverMediaId: coverIds[m.cover] ?? null,
        socialMediaId: coverIds[m.cover] ?? null,
        seoTitle: m.title.slice(0, 70),
        seoDescription: m.description?.slice(0, 200) ?? null,
        status: "PUBLISHED",
        isFeatured: Boolean(m.featured),
        publishedAt,
        authorId: authorIds[m.authorIndex],
        categoryId: categoryIds[m.categorySlug],
        createdAt: daysAgo(m.days + 1),
        updatedAt: publishedAt,
        slides: {
          create: m.slides.map((s, i) => ({
            order: i,
            title: s.title ?? null,
            body: s.body,
            mediaId: s.media ? coverIds[s.media] ?? null : null,
          })),
        },
      },
    });
    createdMicroblogs.push(row.id);
  }

  // quizzes
  console.log("→ quizzes");
  const createdQuizzes: string[] = [];
  for (const q of QUIZZES) {
    const publishedAt = daysAgo(q.days);
    const quiz = await prisma.quiz.create({
      data: {
        title: q.title,
        slug: slugify(q.title),
        description: q.description,
        kind: q.kind,
        coverMediaId: coverIds[q.cover] ?? null,
        seoTitle: q.title.slice(0, 70),
        seoDescription: q.description?.slice(0, 200) ?? null,
        status: "PUBLISHED",
        isFeatured: Boolean(q.featured),
        publishedAt,
        createdAt: daysAgo(q.days + 1),
        updatedAt: publishedAt,
        results: {
          create: q.results.map((r, i) => ({
            order: i,
            title: r.title,
            description: r.description,
            imageId: r.image ? coverIds[r.image] ?? null : null,
            minScore: q.kind === "KNOWLEDGE" ? (r.minScore ?? 0) : null,
          })),
        },
        questions: {
          create: q.questions.map((question, qi) => ({
            order: qi,
            prompt: question.prompt,
          })),
        },
      },
      include: { questions: { orderBy: { order: "asc" } }, results: { orderBy: { order: "asc" } } },
    });

    // map answer resultKey → created result ids by order
    const resultIdByKey = new Map(q.results.map((r, i) => [r.key, quiz.results[i]?.id]));
    for (const [qi, question] of q.questions.entries()) {
      const questionRow = quiz.questions[qi];
      await prisma.quizAnswer.createMany({
        data: question.answers.map((ans, ai) => ({
          questionId: questionRow.id,
          order: ai,
          text: ans.text,
          isCorrect: Boolean(ans.isCorrect),
          resultId: ans.resultKey ? resultIdByKey.get(ans.resultKey) ?? null : null,
        })),
      });
    }

    // fictional attempt counts for social proof
    const totalAttempts = 400 + Math.floor(Math.random() * 1200);
    for (let i = 0; i < Math.min(30, totalAttempts); i++) {
      const result = quiz.results[i % quiz.results.length];
      await prisma.quizAttempt.create({
        data: {
          quizId: quiz.id,
          resultId: result.id,
          score: q.kind === "KNOWLEDGE" ? (result.minScore ?? 3) : 3,
          total: q.questions.length,
          createdAt: daysAgo(Math.random() * q.days),
        },
      });
    }
    createdQuizzes.push(quiz.id);
  }

  // events
  console.log("→ events");
  const createdEvents: string[] = [];
  for (const e of EVENTS) {
    const startsAt = hoursFromNow(e.inDays * 24);
    const row = await prisma.event.create({
      data: {
        title: e.title,
        slug: slugify(e.title),
        description: e.description,
        coverMediaId: coverIds[e.cover] ?? null,
        kind: e.kind,
        startsAt,
        endsAt: new Date(startsAt.getTime() + e.durationHours * 3600_000),
        venue: e.venue,
        location: e.location,
        ticketUrl: e.ticketUrl ?? null,
        status: "PUBLISHED",
        isFeatured: Boolean(e.featured),
        publishedAt: daysAgo(3),
      },
    });
    createdEvents.push(row.id);
  }

  // videos
  console.log("→ videos");
  const createdVideos: string[] = [];
  for (const v of VIDEOS) {
    const row = await prisma.video.create({
      data: {
        title: v.title,
        slug: slugify(v.title),
        description: v.description,
        youtubeId: v.youtubeId ?? null,
        externalUrl: v.externalUrl ?? null,
        thumbnailMediaId: coverIds[v.thumbnail] ?? null,
        categoryId: v.categorySlug ? categoryIds[v.categorySlug] : null,
        status: "PUBLISHED",
        isFeatured: Boolean(v.featured),
        publishedAt: daysAgo(v.days),
      },
    });
    createdVideos.push(row.id);
  }

  // social buzz — verified real entries
  console.log("→ social buzz (verified real URLs)");
  for (const s of SOCIAL_POSTS) {
    const { deriveSocialMeta } = await import("../src/lib/social");
    const meta = deriveSocialMeta({ platform: s.platform, contentUrl: s.contentUrl });
    if (!meta.valid) {
      console.warn(`  ! invalid ${s.platform} URL skipped: ${s.contentUrl}`);
      continue;
    }
    // official deterministic thumbnail for YouTube entries
    let thumbnailUrl: string | null = null;
    if (s.platform === "YOUTUBE" && meta.videoId) {
      thumbnailUrl = `https://i.ytimg.com/vi/${meta.videoId}/hqdefault.jpg`;
    }
    await prisma.socialPost.create({
      data: {
        platform: s.platform,
        title: s.title,
        creatorName: s.creatorName,
        creatorHandle: s.creatorHandle,
        profileUrl: s.profileUrl,
        contentUrl: s.contentUrl,
        embedUrl: meta.embedUrl,
        thumbnailUrl,
        caption: s.caption ?? null,
        contentType: s.contentType,
        durationLabel: s.durationLabel ?? null,
        categoryId: s.categorySlug ? categoryIds[s.categorySlug] ?? null : null,
        isFeatured: Boolean(s.isFeatured),
        displayOrder: s.displayOrder,
        status: "PUBLISHED",
        publishedAt: daysAgo(1),
      },
    });
  }

  // homepage configuration
  console.log("→ homepage configuration");
  const bySlug = (s: string) => createdArticles.find((a) => a.slug === s)?.id ?? null;
  await prisma.homepageConfiguration.create({
    data: {
      id: "default",
      data: {
        heroArticleId: bySlug(slugify(ARTICLES[0].title)),
        secondaryArticleIds: [bySlug(slugify(ARTICLES[1].title)), bySlug(slugify(ARTICLES[2].title))].filter(Boolean),
        breakingArticleIds: [bySlug(slugify(ARTICLES[0].title)), bySlug(slugify(ARTICLES[10].title))].filter(Boolean),
        trendingArticleIds: createdArticles.slice(0, 6).map((a) => a.id),
        popularOverrideIds: [],
        categorySlugs: ["entertainment", "culture", "lifestyle", "tech", "news", "music", "gaming"],
        microblogIds: createdMicroblogs,
        quizIds: createdQuizzes,
        eventIds: createdEvents,
        videoIds: createdVideos,
        latestLimit: 12,
      } as never,
    },
  });

  // settings
  console.log("→ site settings");
  await prisma.siteSetting.create({
    data: {
      key: "settings.general",
      group: "general",
      value: {
        siteName: "BUZZROOM",
        tagline: "The Internet Has A Lot To Say.",
        description: "BUZZROOM is a next-generation digital culture and entertainment magazine covering trending news, internet culture, music, movies, gaming and the lifestyle that moves the feed. All demo content is fictional.",
        siteUrl: "http://localhost:3000",
        contactEmail: "hello@buzzroom.test",
        contactPhone: "+1 (555) 010-2026",
        address: "Demo Studio 7, Internet City",
      } as never,
    },
  });
  await prisma.siteSetting.create({
    data: {
      key: "settings.brand",
      group: "brand",
      value: {
        socials: {
          twitter: "https://x.com/buzzroom",
          instagram: "https://instagram.com/buzzroom",
          tiktok: "https://tiktok.com/@buzzroom",
          youtube: "https://youtube.com/@buzzroom",
          linkedin: "https://linkedin.com/company/buzzroom",
        },
        defaultTheme: "light",
      } as never,
    },
  });
  await prisma.siteSetting.create({
    data: { key: "settings.seo", group: "seo", value: { defaultTitle: "", defaultDescription: "", socialImageMediaId: null, indexSite: true } as never },
  });
  await prisma.siteSetting.create({
    data: { key: "settings.editorial", group: "editorial", value: { defaultAuthorId: authorIds[0], articlesPerPage: 12, showReadingTime: true, showViewCounts: false } as never },
  });

  // audience samples
  console.log("→ newsletter & inbox samples");
  const subscriberEmails = ["jamie@demoinbox.test", "taylor@demoinbox.test", "riley@demoinbox.test", "casey@demoinbox.test", "morgan@demoinbox.test", "avery@demoinbox.test", "quinn@demoinbox.test"];
  for (const [i, email] of subscriberEmails.entries()) {
    await prisma.newsletterSubscriber.create({
      data: { email, name: email.split("@")[0].replace(/^./, (c) => c.toUpperCase()), source: "website", createdAt: daysAgo(30 - i * 4) },
    });
  }
  await prisma.contactSubmission.createMany({
    data: [
      { name: "Jordan Lee", email: "jordan@demo.test", subject: "Pitch: oral history of a vanished platform", message: "Hi BUZZROOM — I have a fictional oral history pitch about a platform the internet forgot. Demo message.", createdAt: daysAgo(2) },
      { name: "Alex Kim", email: "alex@demo.test", subject: "Corrections request", message: "Demo contact message about a fictional correction. Status flow demo.", createdAt: daysAgo(5), status: "READ" },
      { name: "Rae Martinez", email: "rae@demo.test", subject: "Partnership inquiry", message: "Fictional partnership inquiry — inbox status demo.", createdAt: daysAgo(8), status: "REPLIED" },
    ],
  });

  // audit trail
  await prisma.auditLog.createMany({
    data: [
      { userId: users["editor@buzzroom.test"], action: "article.publish", entityType: "Article", metadata: { title: ARTICLES[0].title }, createdAt: daysAgo(1) },
      { userId: users["editor@buzzroom.test"], action: "article.approve", entityType: "Article", metadata: { title: ARTICLES[1].title }, createdAt: daysAgo(2) },
      { userId: users["author@buzzroom.test"], action: "article.submit", entityType: "Article", metadata: { title: ARTICLES[1].title }, createdAt: daysAgo(3) },
      { userId: users["media@buzzroom.test"], action: "media.upload", entityType: "MediaAsset", metadata: { count: Object.keys(coverIds).length }, createdAt: daysAgo(7) },
      { userId: users["superadmin@buzzroom.test"], action: "quiz.create", entityType: "Quiz", metadata: { count: QUIZZES.length }, createdAt: daysAgo(8) },
    ],
  });

  console.log(`✔ Seed complete: ${createdArticles.length} published articles (+3 workflow demos), ${CATEGORIES.length} categories, ${AUTHORS.length} authors, ${MICROBLOGS.length} microblogs, ${QUIZZES.length} quizzes, ${EVENTS.length} events, ${VIDEOS.length} videos, ${SOCIAL_POSTS.length} verified social entries.`);

  // editorial slideshows (homepage hero + category featured stories)
  const slides = await seedSlideshows(prisma);
  console.log(`✔ Slideshows: ${slides.created} seeded${slides.skipped.length ? `, skipped: ${slides.skipped.join("; ")}` : ""}`);
  console.log("  CMS demo accounts: superadmin@buzzroom.test / Admin!2026 · editor@buzzroom.test / Editor!2026 · author@buzzroom.test / Author!2026");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

