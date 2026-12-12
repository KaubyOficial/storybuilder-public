import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3">
      <h2 className="font-serif text-3xl">404</h2>
      <p className="text-neutral-600">Página não encontrada.</p>
      <Link to="/" className="text-blue-600 underline">
        Voltar para a home
      </Link>
    </div>
  );
}
