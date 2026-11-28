import { Button } from "../components/ui";

export default function NotFound() {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-start justify-center py-20">
      <p className="font-display text-[9rem] leading-none text-tomato">404</p>
      <h1 className="font-display text-5xl">This page burnt</h1>
      <p className="mt-3 text-lg text-nutmeg">Let's start again with something fresh.</p>
      <div className="mt-8 flex gap-3">
        <Button to="/">Home</Button>
        <Button to="/recipes" variant="outline">Browse recipes</Button>
      </div>
    </div>
  );
}
