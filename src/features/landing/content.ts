export const navLinks = [
  { id: 'top', label: 'Home' },
  { id: 'how', label: 'How it works' },
  { id: 'what', label: 'What moves' },
  { id: 'faq', label: 'FAQ' },
] as const

const tickerWords = [
  'Playlists',
  'Liked songs',
  'Saved albums',
  'Followed artists',
  'Same order',
  'No passwords',
  'Open source',
] as const

export const ticker = [...tickerWords, ...tickerWords]

export const steps = [
  {
    number: '01',
    title: 'Connect both accounts',
    text: "Sign in with Spotify's official login. Your password never reaches Echo. Tokens stay in an encrypted cookie.",
  },
  {
    number: '02',
    title: 'Choose what to bring',
    text: 'Pick playlists one by one or all at once, plus liked songs, albums and artists. Duplicates are skipped.',
  },
  {
    number: '03',
    title: 'Watch it move',
    text: "Live progress and a final report. It's a copy, not a move. Nothing on the old account changes.",
  },
] as const

export const features = [
  {
    title: 'Playlists',
    text: 'Recreated with the same name, description, cover and track order.',
    icon: 'M3 6h12M3 12h12M3 18h8M17 18a2 2 0 1 0 4 0V8l-4 1',
  },
  {
    title: 'Liked songs',
    text: 'Saved from oldest to newest, so “date added” matches your old account.',
    icon: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  },
  {
    title: 'Saved albums',
    text: 'Your album shelf, rebuilt in the order you collected it.',
    icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  },
  {
    title: 'Followed artists',
    text: 'Keep release radar and recommendations working from day one.',
    icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  },
] as const

export const previewRows = [
  {
    name: 'Late night drives',
    meta: '86 tracks',
    status: 'Done',
    tone: 'accent',
    cover: '#3E4F6E',
  },
  { name: 'Liked songs', meta: '1,204 of 1,812', status: '66%', tone: 'white', cover: '#6B3A5E' },
  { name: 'Gym rotation', meta: '52 tracks', status: 'Queued', tone: 'faint', cover: '#7A4A33' },
  { name: 'Saved albums', meta: '94 albums', status: 'Queued', tone: 'faint', cover: '#2F6B67' },
  {
    name: 'Followed artists',
    meta: '210 artists',
    status: 'Queued',
    tone: 'faint',
    cover: '#6E6A3A',
  },
] as const

export const faqs = [
  {
    question: 'Is it safe to connect my accounts?',
    answer:
      "You sign in on Spotify's own page, so your password never reaches Echo. Access tokens live in an encrypted, secure cookie, never in a database.",
  },
  {
    question: 'Will my old account change?',
    answer:
      'No. Everything is copied, not moved. Your old account keeps all its playlists, likes and follows.',
  },
  {
    question: 'Do I need another login, like Google?',
    answer:
      'No. Signing in with your two Spotify accounts is all it takes. There are no Echo accounts and nothing is stored.',
  },
  {
    question: "Why can't I log in?",
    answer:
      'Spotify limits each developer app to 5 authorised accounts, so this public version only works for invited users. You can run your own copy from GitHub.',
  },
  {
    question: "Does it copy other people's playlists?",
    answer:
      'It follows them on your new account. Spotify only shares the tracks of playlists you own or collaborate on.',
  },
  {
    question: 'What about local files?',
    answer:
      "Local files can't be transferred through Spotify's API, so they are skipped and listed in the final report.",
  },
] as const

export const waveform = Array.from({ length: 64 }, (_, index) => {
  const value = Math.abs(Math.sin(index * 0.55) * Math.cos(index * 0.17)) * 0.85 + 0.15
  return { height: Math.round(value * 300), opacity: Number((0.12 + value * 0.22).toFixed(2)) }
})
