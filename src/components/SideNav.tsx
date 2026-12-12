import { NavLink, useParams } from 'react-router-dom';

type Item = { to: (pid: string) => string; label: string; icon: string };

const items: Item[] = [
  { to: (pid) => `/p/${pid}/guide`, label: 'Guide', icon: '📓' },
  { to: (pid) => `/p/${pid}/scenes`, label: 'Scenes', icon: '🎬' },
  { to: (pid) => `/p/${pid}/arc`, label: 'Arc', icon: '🌀' },
  { to: (pid) => `/p/${pid}/write`, label: 'Write', icon: '✍️' },
  { to: (pid) => `/p/${pid}/script`, label: 'Script', icon: '🎞️' },
  { to: (pid) => `/p/${pid}/settings`, label: 'Settings', icon: '⚙️' },
];

type Props = { collapsed: boolean };

export function SideNav({ collapsed }: Props) {
  const { projectId } = useParams();
  const pid = projectId ?? '';

  return (
    <aside
      className={`flex shrink-0 flex-col border-r border-neutral-200 bg-neutral-50 transition-[width] duration-200 ${
        collapsed ? 'w-0 overflow-hidden' : 'w-56'
      }`}
      aria-label="Primary navigation"
    >
      <nav className="flex flex-col p-3">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex items-center gap-2 rounded px-2 py-1.5 text-sm ${
              isActive ? 'bg-neutral-200 font-medium' : 'hover:bg-neutral-100'
            }`
          }
        >
          <span aria-hidden>🏠</span>
          <span>Home</span>
        </NavLink>
        {pid ? (
          <>
            <div
              className="my-3 border-t border-neutral-200"
              role="separator"
              aria-orientation="horizontal"
            />
            <div className="flex flex-col gap-1">
              {items.map((it) => (
                <NavLink
                  key={it.label}
                  to={it.to(pid)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded px-2 py-1.5 text-sm ${
                      isActive ? 'bg-neutral-200 font-medium' : 'hover:bg-neutral-100'
                    }`
                  }
                >
                  <span aria-hidden>{it.icon}</span>
                  <span>{it.label}</span>
                </NavLink>
              ))}
            </div>
          </>
        ) : null}
      </nav>
    </aside>
  );
}
