// Локальные sample-видео в public/videos/.
// Постеры — кадры из тех же файлов в public/posters/.

export type FeedItem = {
  id: string;
  title: string;
  author: string;
  src: string;
  poster: string;
  accent: string; // фоллбэк, пока постер/кадр не подгрузились
};

export const FEED: FeedItem[] = [
  {
    id: "clip-1",
    title: "Big Buck Bunny",
    author: "local",
    src: "/videos/bbb.mp4",
    poster: "/posters/bbb.jpg",
    accent: "#f59e0b",
  },
  {
    id: "clip-2",
    title: "Jellyfish",
    author: "local",
    src: "/videos/jellyfish.mp4",
    poster: "/posters/jellyfish.jpg",
    accent: "#0ea5e9",
  },
  {
    id: "clip-3",
    title: "Sintel",
    author: "local",
    src: "/videos/sintel.mp4",
    poster: "/posters/sintel.jpg",
    accent: "#14b8a6",
  },
  {
    id: "clip-4",
    title: "Flower",
    author: "local",
    src: "/videos/flower.mp4",
    poster: "/posters/flower.jpg",
    accent: "#5b3df5",
  },
  {
    id: "clip-5",
    title: "Movie sample",
    author: "local",
    src: "/videos/movie-sample.mp4",
    poster: "/posters/movie-sample.jpg",
    accent: "#22c55e",
  },
  {
    id: "clip-6",
    title: "Test pattern",
    author: "local",
    src: "/videos/gen-testsrc.mp4",
    poster: "/posters/gen-testsrc.jpg",
    accent: "#8b5cf6",
  },
  {
    id: "clip-7",
    title: "Cellular life",
    author: "local",
    src: "/videos/gen-life.mp4",
    poster: "/posters/gen-life.jpg",
    accent: "#ec4899",
  },
];
