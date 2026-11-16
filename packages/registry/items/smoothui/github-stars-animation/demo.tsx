"use client";

import GitHubStarsAnimation, { type Stargazer } from "./github-stars-animation";

// Datos fijos: sin llamadas a la API de GitHub (límite de peticiones / 401 sin token)
const stargazers: Stargazer[] = [1, 2, 3, 4, 5].map((id) => ({
  avatar_url: `https://avatars.githubusercontent.com/u/${id}?v=4`,
  html_url: "https://github.com/educlopez/smoothui/stargazers",
  login: `usuario-${id}`,
}));

export default function GitHubStarsAnimationDemo() {
  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-8">
      <GitHubStarsAnimation maxAvatars={5} showAvatars starCount={1284} stargazers={stargazers} />
      <GitHubStarsAnimation maxAvatars={3} showAvatars={false} starCount={1284} stargazers={stargazers.slice(0, 3)} />
    </div>
  );
}
