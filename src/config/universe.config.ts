/**
 * Every word, date, colour and music setting in the experience lives here.
 * Names can also be set without rebuilding, in public/personal.js.
 */
export type HotspotKind = 'rose' | 'crown' | 'phone' | 'memory' | 'hidden' | 'call' | 'heart' | 'letter' | 'stars' | 'hero'
export interface HotspotContent { id: string; kind: HotspotKind; label: string; title?: string; message: string }
export interface Beat { text: string; /** extra reading time in seconds */ hold?: number; style?: 'date' | 'whisper' | 'big' }
export interface ChapterContent {
  id: string; numeral: string; title: string; rose: string; roseName: string
  mood: string; beats: Beat[]; exploreHint: string; hotspots: HotspotContent[]
}

const personal = (typeof window !== 'undefined' && (window as any).UNIVERSE_PERSONAL) || {}

export const config = {
  // ---- people -------------------------------------------------------
    recipientName: String(personal.herName || '').trim(),
  senderName: String(personal.myName || '').trim(),
  nicknames: { main: 'My Little Princess', soft: 'Baby' },

  // ---- title --------------------------------------------------------
  siteTitle: 'A Little Universe For You',
  dedication: 'To My Little Princess',
  enterLabel: 'Enter Your Universe',

  // ---- dates --------------------------------------------------------
  dates: { fell: '15 November 2026', fellParticles: ['15', 'November', '2026'] },

  // ---- music --------------------------------------------------------
  music: { startVolume: 0.8, crossfadeSeconds: 4 },

  // ---- pacing -------------------------------------------------------
  pacing: { baseSeconds: 2.2, secondsPerWord: 0.26 },

  // ---- rose colours: deep heart, body, lit rim ----------------------
  roses: {
    pink: { deep: '#a8264f', body: '#ee7f9f', rim: '#ffd9dc' },
    yellow: { deep: '#c96a08', body: '#ffab0e', rim: '#ffec96' },
    white: { deep: '#75656f', body: '#e6dcd4', rim: '#fbf8f6' },
    red: { deep: '#2b0006', body: '#a30a1c', rim: '#e8384a' },
    blue: { deep: '#040b3c', body: '#1541cf', rim: '#8fbcff' },
  },

  intro: {
    lines: [
      'Some stories begin with a plan.',
      'Some begin with a coincidence.',
      'And some begin with a person you never expected to become so special.',
    ],
  },

  chapters: [
    {
      id: 'before', numeral: 'One', title: 'Before You Even Knew', rose: '#f29ab2', roseName: 'Pink', mood: 'pink',
      beats: [
        { text: 'It all started in August, long before you even knew.' },
        { text: 'I used to notice you quietly, admire you from a distance, and wish I had the courage to talk to you.' },
        { text: 'Then one ordinary conversation changed everything.' },
        { text: 'Who knew that talking about your BCA and joining my team would become the beginning of something so special to me?' },
        { text: 'From your office number to your personal number, from little conversations to longer ones, you slowly became someone I looked forward to talking to every day.' },
        { text: 'And without even realising it, I started finding happiness in the smallest moments with you.' },
      ],
      exploreHint: 'Touch the roses. Touch the crown.',
      hotspots: [
        { id: 'phone', kind: 'phone', label: 'Open the notification', message: 'Every time my phone lit up, I hoped it was you.' },
        { id: 'crown', kind: 'crown', label: 'Touch the crown', message: 'My little princess.' },
        { id: 'pink1', kind: 'rose', label: 'Touch a pink rose', message: 'You are adorable without ever trying to be.' },
        { id: 'pink2', kind: 'rose', label: 'Touch a pink rose', message: 'There is a softness about you that makes a whole room feel kinder.' },
        { id: 'pink3', kind: 'rose', label: 'Touch a pink rose', message: 'You are the prettiest part of any ordinary day.' },
      ],
    },
    {
      id: 'fell', numeral: 'Two', title: 'The Day I Fell For You', rose: '#f7c23c', roseName: 'Yellow', mood: 'yellow',
      beats: [
        { text: '15 November 2026.', style: 'date', hold: 2.5 },
        { text: 'A day that probably looked ordinary to everyone else.' },
        { text: 'But for me, it became something unforgettable.' },
        { text: 'I wasn’t in the best mood that day, but somehow, you knew how to make everything feel better.' },
        { text: 'The way you comforted me, the way we held hands, the little things we explored together…', hold: 2 },
        { text: 'You turned an ordinary team lunch into one of my favourite memories.' },
        { text: 'That was the day I truly fell for you.', style: 'big', hold: 1.5 },
        { text: 'Your smile has a kind of beauty that I could never get tired of.' },
      ],
      exploreHint: 'Draw a finger through the air. The butterflies will follow.',
      hotspots: [
        { id: 'yellow1', kind: 'rose', label: 'Touch a yellow rose', message: 'You make warmth look easy.' },
        { id: 'yellow2', kind: 'rose', label: 'Touch a yellow rose', message: 'My bad mood never stood a chance against your kindness.' },
        { id: 'yellow3', kind: 'rose', label: 'Touch a yellow rose', message: 'If that day had a colour, it would be this one.' },
        { id: 'hiddenDay', kind: 'hidden', label: 'Something is hidden in the grass', message: 'Thank you for making that day so beautiful.' },
      ],
    },
    {
      id: 'moments', numeral: 'Three', title: 'The Little Moments That Became Everything', rose: '#f4f1ee', roseName: 'White', mood: 'white',
      beats: [
        { text: 'That beautiful morning at Nahargarh.' },
        { text: 'The little conversations.' },
        { text: 'The moments we spent sitting beside each other.' },
        { text: 'The ordinary office days that somehow became extraordinary.' },
        { text: 'I never realised how much happiness could exist in such simple moments.' },
        { text: 'Your presence made even the most ordinary days feel special.' },
        { text: 'And baby, even on the days when your eyes are filled with tears, you don’t become any less beautiful to me.', hold: 1.5 },
        { text: 'You don’t have to smile to deserve affection.', hold: 1 },
        { text: 'I just wish I could make the difficult moments feel a little lighter.' },
      ],
      exploreHint: 'Six white roses. Six memories.',
      hotspots: [
        { id: 'm1', kind: 'memory', label: 'Memory one', title: 'Our morning trip', message: 'That beautiful morning at Nahargarh. I wish I could experience it all over again.' },
        { id: 'm2', kind: 'memory', label: 'Memory two', title: 'Our office seats', message: 'Sitting beside you made even the most ordinary working days feel special.' },
        { id: 'm3', kind: 'memory', label: 'Memory three', title: 'Your smile', message: 'That adorable smile of yours. I could never get tired of seeing it.' },
        { id: 'm4', kind: 'memory', label: 'Memory four', title: 'Your little names for me', message: 'Baby. Babu. Somehow, even my own name sounds different when you say it.' },
        { id: 'm5', kind: 'memory', label: 'Memory five', title: 'Your vulnerable moments', message: 'Even when you cry, I see someone beautiful. I just wish I could make your heart feel lighter.' },
        { id: 'm6', kind: 'memory', label: 'Memory six', title: 'Our conversations', message: 'I never expected a simple conversation to become such an important part of my day.' },
      ],
    },
    {
      id: 'night', numeral: 'Four', title: 'My Favourite Part of the Night', rose: '#c4162c', roseName: 'Red', mood: 'red',
      beats: [
        { text: 'Somewhere between our late-night calls and our endless conversations, you became my favourite person to talk to.' },
        { text: 'When you call me baby…', style: 'big' },
        { text: 'When you call me babu…', style: 'big' },
        { text: 'When you say you miss me…', style: 'big' },
        { text: 'When you say you love me…', style: 'big' },
        { text: 'Those little moments stay with me.' },
        { text: 'I adore your smile, your voice, your expressions and all those little things that make you, you.' },
        { text: 'Sometimes, even after talking to you for hours, I still wish we had another minute.' },
        { text: 'I could admire you a thousand times and still find something new to love about you.' },
        { text: 'You have become my favourite thought in the middle of an ordinary day.' },
        { text: 'I don’t know how to measure what I feel for you.' },
        { text: 'I just know that you mean a lot to me.', hold: 1.5 },
      ],
      exploreHint: 'Trace the stars with your finger.',
      hotspots: [
        { id: 'stars', kind: 'stars', label: 'Light the constellation', message: 'I love you.' },
        { id: 'call', kind: 'call', label: 'Touch the two lights', message: 'Two lights, one line between them. My favourite part of the night.' },
        { id: 'heart', kind: 'heart', label: 'Feel the heartbeat', message: 'This is what it does when your name appears.' },
        { id: 'red1', kind: 'rose', label: 'Touch a red rose', message: 'Your voice is the loveliest way for a day to end.' },
        { id: 'red2', kind: 'rose', label: 'Touch a red rose', message: 'Your expressions say everything before you do, and I adore every one of them.' },
        { id: 'note', kind: 'letter', label: 'Open the hidden note', message: 'I love you.\n\nI love your laugh, your little names for me, and the way you are completely yourself.\n\nYou don’t have to do anything with this note. I only wanted you to have it.' },
      ],
    },
    {
      id: 'blue', numeral: 'Five', title: 'Until We Talk Again, My Blue Rose', rose: '#4f86f0', roseName: 'Blue', mood: 'blue',
      beats: [{ text: '', hold: 7 }],
      exploreHint: 'Touch the rose.',
      hotspots: [{ id: 'hero', kind: 'hero', label: 'Touch the blue rose', message: '' }],
    },
  ] as ChapterContent[],

  letter: {
    greeting: 'My little princess,',
    paragraphs: [
      'I know you’re going away for a few days, and we might not be able to talk the way we usually do.',
      'I’ll miss your voice, your random messages, your sweet little names for me and our late-night conversations.',
      'Part of me is afraid that time and distance might change things between us. But I don’t want that fear to take away from your happiness.',
      'Enjoy the mountains. Play in the snow. Laugh with your family. Make beautiful memories. Smile as much as you can.',
      'You don’t have to worry about replying to me or finding a network.',
      'I made this little universe so that whenever you open it, you can remember how beautiful, special and deeply appreciated you are.',
      'From that first conversation in the office to the day we held hands, from our Nahargarh trip to all those ordinary moments sitting beside each other, everything has become a beautiful part of my memories.',
      'I don’t know what the future holds for us, but I’m grateful for every beautiful moment we’ve shared.',
      'I hope you always remember how precious your smile is and how much happiness you deserve.',
      'Take care of yourself, baby.',
      'Have the most beautiful trip.',
    ],
    closing: 'With lots and lots of love.',
  },

  finale: {
    starWords: ['My', 'Little', 'Princess'],
    lines: ['I couldn’t bring you the stars…', 'So I made you a little universe of your own.', 'For you, my beautiful blue rose.'],
    keep: 'Keep This Little Universe', again: 'Read my letter again', memories: 'Revisit our memories', replay: 'Replay the entire journey',
  },
}
export type RoseKey = keyof typeof config.roses
/** beats shown in a chapter: title card + story lines + free exploration */
export const beatCount = (c: number) => config.chapters[c].beats.length + 2
