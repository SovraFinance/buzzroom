/* eslint-disable no-console */
/**
 * BUZZROOM seed — demo content for the public site + CMS.
 * All articles, authors, quotes and statistics are FICTIONAL sample material
 * created for demonstration purposes.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { PERMISSIONS, ROLE_PERMISSIONS } from "../src/lib/permissions";
import type { UserRole } from "@prisma/client";

const prisma = new PrismaClient();

const SEED_ARTICLES_DIR = path.resolve(__dirname, "../storage/seed/articles");
const SEED_AVATARS_DIR = path.resolve(__dirname, "../storage/seed/avatars");
const UPLOADS_DIR = path.resolve(process.env.MEDIA_STORAGE_DIR ?? path.join(__dirname, "../storage/uploads"));

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

let counter = 0;
function uid(prefix: string): string {
  counter += 1;
  return `${prefix}-seed-${counter.toString().padStart(3, "0")}-${randomBytes(4).toString("hex")}`;
}

function slugify(input: string): string {
  return input.toLowerCase().replace(/['"–—]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 24 * 3600 * 1000);
}
function daysFromNow(n: number): Date {
  return new Date(Date.now() + n * 24 * 3600 * 1000);
}

async function importSeedImage(kind: "IMAGE", dir: string, filename: string): Promise<{ id: string; originalName: string }> {
  const id = uid("media");
  const originalName = filename;
  const yyyy = "2026";
  const mm = "01";
  const storageKey = `${yyyy}/${mm}/${id}-${filename}`;
  const source = path.join(dir, filename);
  try {
    const buffer = await fs.readFile(source);
    const target = path.join(UPLOADS_DIR, storageKey);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, buffer);
    await prisma.mediaAsset.create({
      data: {
        id,
        kind,
        mimeType: filename.endsWith(".jpg") || filename.endsWith(".jpeg") ? "image/jpeg" : "image/png",
        size: buffer.length,
        width: 1600,
        height: 1067,
        originalName,
        storageKey,
      },
    });
    return { id, originalName };
  } catch (error) {
    console.warn(`  ! missing seed image ${filename} — skipped`);
    return { id: "", originalName };
  }
}

// ---------------------------------------------------------------------------
// content builders (fictional editorial copy)
// ---------------------------------------------------------------------------

const p = (...paragraphs: string[]) => paragraphs.map((t) => `<p>${t}</p>`).join("");
const h2 = (t: string) => `<h2>${t}</h2>`;
const h3 = (t: string) => `<h3>${t}</h3>`;
const quote = (t: string) => `<blockquote><p>${t}</p></blockquote>`;
const ul = (...items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;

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
  days: number; // published N days ago
  views: number;
  featured?: boolean;
  breaking?: boolean;
}

// ---------------------------------------------------------------------------
// categories
// ---------------------------------------------------------------------------

const CATEGORIES = [
  { name: "News", slug: "news", color: "#FF5A36", order: 1, description: "Fast, verified reporting on the stories shaking the internet right now.", seoTitle: "News — breaking internet stories", seoDescription: "Fast, verified reporting on the stories shaking the internet right now." },
  { name: "Tech", slug: "tech", color: "#3457FF", order: 2, description: "AI, gadgets, gaming and the platforms rewiring daily life.", seoTitle: "Tech — AI, gadgets and gaming", seoDescription: "Deep, readable takes on AI, gadgets, gaming and the platforms rewiring daily life." },
  { name: "Business", slug: "business", color: "#00B39F", order: 3, description: "Startup land, the creator economy and money culture — decoded.", seoTitle: "Business — startups and the creator economy", seoDescription: "Startup land, the creator economy and money culture, decoded for humans." },
  { name: "Entertainment", slug: "entertainment", color: "#B324C4", order: 4, description: "Movies, music, streaming and the fandoms that run the internet.", seoTitle: "Entertainment — streaming, music and fandoms", seoDescription: "Movies, music, streaming and the fandoms that run the internet." },
  { name: "Culture", slug: "culture", color: "#F2C94C", order: 5, description: "Fashion, art, identity and the aesthetics moving through the feed.", seoTitle: "Culture — fashion, art and aesthetics", seoDescription: "Fashion, art, identity and the aesthetics moving through the feed." },
  { name: "Lifestyle", slug: "lifestyle", color: "#30A46C", order: 6, description: "Food, travel, wellness and the rituals of living extremely online.", seoTitle: "Lifestyle — food, travel and wellness", seoDescription: "Food, travel, wellness and the rituals of living extremely online." },
  { name: "Sports", slug: "sports", color: "#7C5CFF", order: 7, description: "Courts, pitches, esports arenas and the new golden age of fan culture.", seoTitle: "Sports — courts, pitches and esports", seoDescription: "Courts, pitches, esports arenas and the new golden age of fan culture." },
];

const TAGS = [
  "AI", "creator economy", "streaming", "gaming", "esports", "fashion", "sneakers", "music",
  "startups", "funding", "climate", "social media", "virality", "coffee", "interiors", "marathon",
  "basketball", "fandom", "privacy", "web culture", "nightlife", "food", "wellness", "skate",
];

// ---------------------------------------------------------------------------
// authors (fictional)
// ---------------------------------------------------------------------------

const AUTHORS = [
  { name: "Maya Reyes", email: "maya.reyes@buzzroom.test", position: "Editor-in-Chief", avatar: "author-1.jpg", bio: "Maya has covered internet culture for seven years and still cannot log off. She leads the BUZZROOM newsroom and writes the weekly flagship." },
  { name: "Devon Carter", email: "devon.carter@buzzroom.test", position: "Senior Tech Reporter", avatar: "author-2.jpg", bio: "Devon covers AI, platforms and the gadgets promising to change everything. He owns more keyboards than he admits publicly." },
  { name: "Lena Kowalski", email: "lena.kowalski@buzzroom.test", position: "Culture Editor", avatar: "author-3.jpg", bio: "Lena decodes aesthetics, fashion drops and the micro-communities that decide what is cool three months before you hear about it." },
  { name: "Marco Silva", email: "marco.silva@buzzroom.test", position: "Sports Writer", avatar: "author-4.jpg", bio: "Marco grew up on courts and in esports arenas. He writes about the athletes and fandoms turning sport into internet native spectacle." },
  { name: "Nico Bright", email: "nico.bright@buzzroom.test", position: "Staff Writer", avatar: "author-5.jpg", bio: "Nico writes about nightlife, streaming wars and whatever the algorithm coughs up next. Previously a meme archivist." },
  { name: "Priya Nair", email: "priya.nair@buzzroom.test", position: "Business Editor", avatar: "author-6.jpg", bio: "Priya tracks the money moving through the creator economy, startup land and the weird new financial products nobody asked for." },
];

// ---------------------------------------------------------------------------
// articles — fictional editorial content
// ---------------------------------------------------------------------------

const ARTICLES: ArticleSeed[] = [
  {
    title: "Inside the 3 A.M. Festival Rave That Rewrote This Summer's Rulebook",
    subtitle: "How a scrappy collective turned an abandoned warehouse district into the loudest signal in music culture.",
    excerpt: "No headline act. No official lineup leak. Just a coordinates drop, 40,000 people and the most staged-genius chaos of the summer.",
    categorySlug: "entertainment",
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
    tags: ["fashion", "sneakers"],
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
    categorySlug: "business",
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
    featured: true,
  },
  {
    title: "Esports' New Arena Sellout Proves the Crowd IS the Content",
    subtitle: "40,000 tickets in 11 minutes for a league most TV networks still can't pronounce.",
    excerpt: "The fandom flywheel, explained through a fictional championship weekend.",
    categorySlug: "sports",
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
    tags: ["streaming"],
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
    categorySlug: "sports",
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
    categorySlug: "business",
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
        "Retention is 2.3x higher on 'single take, single take' formats vs. edited promos.",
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
    categorySlug: "culture",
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
    categorySlug: "sports",
    authorIndex: 3,
    tags: ["basketball"],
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
    categorySlug: "business",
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
    tags: ["web culture"],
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
      p("Fictional demonstration article — brands and figures are invented for this demo platform."),
    days: 20,
    views: 5900,
  },
  {
    title: "Streaming's Music Discovery Problem Was Solved by a Group Chat",
    subtitle: "The fictional playlist app that grew by being deliberately unscalable.",
    excerpt: "Small, social, and weirdly effective.",
    categorySlug: "entertainment",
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
    categorySlug: "sports",
    authorIndex: 3,
    tags: ["basketball", "music"],
    image: "cover-basketball.jpg",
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
      p("Fictional demonstration article — venues and figures are invented for this demo platform."),
    days: 24,
    views: 3600,
  },
  {
    title: "How a Meme About Meeting Notes Became a $4M SaaS",
    subtitle: "A fictional origin story of the internet's favorite joke-turned-product.",
    excerpt: "From shitpost to cash flow in eleven months.",
    categorySlug: "business",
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
];

// ---------------------------------------------------------------------------
// seed runner
// ---------------------------------------------------------------------------

async function main() {
  console.log("Seeding BUZZROOM…");

  // 1. wipe (idempotent reseeding)
  await prisma.$transaction([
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
    prisma.homepageConfiguration.deleteMany(),
    prisma.siteSetting.deleteMany(),
    prisma.passwordResetToken.deleteMany(),
    prisma.role.deleteMany(),
    prisma.permission.deleteMany(),
  ]);

  // 2. roles + permissions
  console.log("→ roles & permissions");
  for (const [key, description] of Object.entries(PERMISSIONS)) {
    await prisma.permission.create({ data: { key, description } });
  }
  const roleRows: Record<string, string> = {};
  for (const role of Object.keys(ROLE_PERMISSIONS)) {
    const row = await prisma.role.create({
      data: {
        key: role as UserRole,
        label: role.replace("_", " "),
        description: `${role} role`,
        permissions: { connect: ROLE_PERMISSIONS[role as UserRole].map((k) => ({ key: k })) },
      },
    });
    roleRows[role] = row.id;
  }

  // 3. users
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

  // 4. media folders + images
  console.log("→ media library");
  const folderEditorial = await prisma.mediaFolder.create({ data: { name: "Editorial", slug: "editorial" } });
  await prisma.mediaFolder.create({ data: { name: "Portraits", slug: "portraits" } });

  const coverIds: Record<string, string> = {};
  const avatarIds: Record<string, string> = {};
  for (const file of await fs.readdir(SEED_ARTICLES_DIR)) {
    if (!/\.(jpe?g|png|webp|gif)$/i.test(file)) continue;
    const asset = await importSeedImage("IMAGE", SEED_ARTICLES_DIR, file);
    if (asset.id) {
      coverIds[file] = asset.id;
      await prisma.mediaAsset.update({ where: { id: asset.id }, data: { folderId: folderEditorial.id, alt: "Fictional demonstration photography for BUZZROOM demo content" } });
    }
  }
  for (const file of await fs.readdir(SEED_AVATARS_DIR)) {
    if (!/\.(jpe?g|png|webp)$/i.test(file)) continue;
    const asset = await importSeedImage("IMAGE", SEED_AVATARS_DIR, file);
    if (asset.id) {
      avatarIds[file] = asset.id;
      await prisma.mediaAsset.update({ where: { id: asset.id }, data: { folderId: (await prisma.mediaFolder.findUnique({ where: { slug: "portraits" } }))!.id, alt: "Fictional staff portrait (demo)" } });
    }
  }

  // 5. categories
  console.log("→ categories");
  const CATEGORY_IMAGES: Record<string, string> = {
    news: "cover-city.jpg",
    tech: "cover-ai.jpg",
    business: "cover-founder.jpg",
    entertainment: "cover-cinema.jpg",
    culture: "cover-fashion.jpg",
    lifestyle: "cover-interior.jpg",
    sports: "cover-basketball.jpg",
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

  // 6. authors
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

  // 7. tags
  const tagIds: Record<string, string> = {};
  for (const t of TAGS) {
    const row = await prisma.tag.create({ data: { name: t, slug: slugify(t) } });
    tagIds[t] = row.id;
  }

  // 8. articles
  console.log("→ articles");
  const createdArticles: Array<{ id: string; slug: string; status: string; publishedAt: Date | null; title: string }> = [];
  for (const a of ARTICLES) {
    const days = a.days;
    const publishedAt = daysAgo(days);
    const row = await prisma.article.create({
      data: {
        title: a.title,
        slug: slugify(a.title),
        subtitle: a.subtitle,
        excerpt: a.excerpt,
        content: a.content,
        plainText: a.content.replace(/<[^>]+>/g, " "),
        readingTime: Math.max(2, Math.round(a.content.replace(/<[^>]+>/g, " ").split(/\s+/).length / 220)),
        status: days > 20 ? "PUBLISHED" : "PUBLISHED",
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
        createdAt: daysAgo(days + 2),
        updatedAt: publishedAt,
        tags: { create: a.tags.map((t) => ({ tagId: tagIds[t] })) },
      },
    });
    createdArticles.push({ id: row.id, slug: row.slug, status: row.status, publishedAt: row.publishedAt, title: row.title });
  }

  // A scheduled article (server-side scheduler demo)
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

  // Draft + pending review examples for the CMS demo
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

  // 9. homepage configuration
  console.log("→ homepage configuration");
  const bySlug = (s: string) => createdArticles.find((a) => a.slug === s)?.id ?? null;
  await prisma.homepageConfiguration.create({
    data: {
      id: "default",
      data: {
        heroArticleId: bySlug(slugify(ARTICLES[0].title)),
        secondaryArticleIds: [
          bySlug(slugify(ARTICLES[1].title)),
          bySlug(slugify(ARTICLES[2].title)),
        ].filter(Boolean),
        breakingArticleIds: [
          bySlug(slugify(ARTICLES[0].title)),
          bySlug(slugify(ARTICLES[10].title)),
        ].filter(Boolean),
        trendingArticleIds: createdArticles.slice(0, 6).map((a) => a.id),
        popularOverrideIds: [],
        categorySlugs: ["news", "tech", "business", "entertainment", "culture", "lifestyle", "sports"],
        latestLimit: 12,
      } as never,
    },
  });

  // 10. site settings
  console.log("→ site settings");
  await prisma.siteSetting.create({
    data: {
      key: "settings.general",
      group: "general",
      value: {
        siteName: "BUZZROOM",
        tagline: "Stories That Move The Internet.",
        description: "BUZZROOM is a next-generation digital magazine covering internet culture, tech, business, entertainment and the lifestyle that moves the internet. All demo content is fictional.",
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
    data: {
      key: "settings.seo",
      group: "seo",
      value: { defaultTitle: "", defaultDescription: "", socialImageMediaId: null, indexSite: true } as never,
    },
  });
  await prisma.siteSetting.create({
    data: {
      key: "settings.editorial",
      group: "editorial",
      value: { defaultAuthorId: authorIds[0], articlesPerPage: 12, showReadingTime: true, showViewCounts: false } as never,
    },
  });

  // 11. audience samples
  console.log("→ newsletter & inbox samples");
  for (const [i, email] of ["jamie@demoinbox.test", "taylor@demoinbox.test", "riley@demoinbox.test", "casey@demoinbox.test", "morgan@demoinbox.test"].entries()) {
    await prisma.newsletterSubscriber.create({
      data: { email, name: email.split("@")[0].replace(/^./, (c) => c.toUpperCase()), source: "website", createdAt: daysAgo(30 - i * 5) },
    });
  }
  await prisma.contactSubmission.createMany({
    data: [
      { name: "Jordan Lee", email: "jordan@demo.test", subject: "Pitch: oral history of a vanished platform", message: "Hi BUZZROOM — I have a fictional oral history pitch about a platform the internet forgot. Demo message.", createdAt: daysAgo(2) },
      { name: "Alex Kim", email: "alex@demo.test", subject: "Corrections request", message: "Demo contact message about a fictional correction. Status flow demo.", createdAt: daysAgo(5), status: "READ" },
      { name: "Rae Martinez", email: "rae@demo.test", subject: "Partnership inquiry", message: "Fictional partnership inquiry — inbox status demo.", createdAt: daysAgo(8), status: "REPLIED" },
    ],
  });

  // 12. audit trail
  await prisma.auditLog.createMany({
    data: [
      { userId: users["editor@buzzroom.test"], action: "article.publish", entityType: "Article", metadata: { title: ARTICLES[0].title }, createdAt: daysAgo(1) },
      { userId: users["editor@buzzroom.test"], action: "article.approve", entityType: "Article", metadata: { title: ARTICLES[1].title }, createdAt: daysAgo(2) },
      { userId: users["author@buzzroom.test"], action: "article.submit", entityType: "Article", metadata: { title: ARTICLES[1].title }, createdAt: daysAgo(3) },
      { userId: users["superadmin@buzzroom.test"], action: "settings.update", entityType: "SiteSetting", entityId: "general", createdAt: daysAgo(6) },
      { userId: users["media@buzzroom.test"], action: "media.upload", entityType: "MediaAsset", metadata: { count: Object.keys(coverIds).length }, createdAt: daysAgo(7) },
    ],
  });

  console.log(`✔ Seed complete: ${createdArticles.length} published articles (+3 workflow demos), ${CATEGORIES.length} categories, ${AUTHORS.length} authors, ${TAGS.length} tags, ${Object.keys(coverIds).length + Object.keys(avatarIds).length} media assets.`);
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
