import { useState } from 'react';
import {
  Button,
  IconButton,
  Input,
  Textarea,
  Select,
  Card,
  Badge,
  Chip,
  Avatar,
  Tabs,
  Modal,
  Drawer,
  type BadgeVariant,
} from '@/components/ui';

const BADGES: BadgeVariant[] = ['neutral', 'accent', 'success', 'warning', 'danger', 'info'];

export function ComponentsGallery() {
  const [tab, setTab] = useState<'buttons' | 'forms' | 'feedback' | 'surfaces'>('buttons');
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <h1 className="font-serif text-4xl font-semibold text-[var(--color-ink)]">
          Design System — Components
        </h1>
        <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
          Galeria viva de todos os primitives em <code>src/components/ui/</code>.
        </p>
      </header>

      <Tabs
        items={[
          { value: 'buttons', label: 'Buttons & Chips' },
          { value: 'forms', label: 'Forms' },
          { value: 'feedback', label: 'Feedback' },
          { value: 'surfaces', label: 'Surfaces' },
        ]}
        value={tab}
        onChange={setTab}
        ariaLabel="Categorias da galeria"
      />

      {tab === 'buttons' ? (
        <Section title="Button">
          <Row>
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="link">Link</Button>
          </Row>
          <Row>
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
          </Row>
          <Row>
            <IconButton aria-label="Editar">✏️</IconButton>
            <IconButton aria-label="Excluir" variant="danger">
              🗑
            </IconButton>
            <IconButton aria-label="Star" variant="secondary">
              ★
            </IconButton>
          </Row>
          <Subtitle>Chips</Subtitle>
          <Row>
            <Chip>Default</Chip>
            <Chip variant="filled">Filled</Chip>
            <Chip variant="colored" color="#A8895A">
              Colored
            </Chip>
            <Chip onClick={() => {}}>Selectable</Chip>
            <Chip selected onClick={() => {}}>
              Selected
            </Chip>
            <Chip onRemove={() => {}} removeLabel="Remover">
              Removível
            </Chip>
          </Row>
        </Section>
      ) : null}

      {tab === 'forms' ? (
        <Section title="Inputs">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input label="Default" placeholder="Digite algo…" />
            <Input label="Com hint" hint="Mínimo 3 caracteres" placeholder="..." />
            <Input label="Com erro" error="Campo obrigatório" defaultValue="" />
            <Input label="Disabled" disabled defaultValue="Não editável" />
            <Input label="Filled" variant="filled" placeholder="Busca…" />
            <Input label="Com ícones" iconLeft="🔍" iconRight="⌘K" placeholder="Buscar" />
          </div>
          <Subtitle>Textarea</Subtitle>
          <Textarea label="Resumo" rows={4} placeholder="Conte a história em poucas linhas…" />
          <Subtitle>Select</Subtitle>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Select label="Gênero" defaultValue="thriller">
              <option value="thriller">Thriller</option>
              <option value="fantasy">Fantasia</option>
              <option value="romance">Romance</option>
            </Select>
            <Select label="Tamanho lg" size="lg" defaultValue="a">
              <option value="a">Opção A</option>
              <option value="b">Opção B</option>
            </Select>
          </div>
        </Section>
      ) : null}

      {tab === 'feedback' ? (
        <Section title="Badge">
          <Row>
            {BADGES.map((v) => (
              <Badge key={v} variant={v}>
                {v}
              </Badge>
            ))}
          </Row>
          <Row>
            {BADGES.map((v) => (
              <Badge key={`${v}-dot`} variant={v} dot aria-label={`status ${v}`} />
            ))}
          </Row>
          <Subtitle>Avatar</Subtitle>
          <Row>
            <Avatar size="xs" name="Caio Ferreira" />
            <Avatar size="sm" name="Caio Ferreira" />
            <Avatar size="md" name="Caio Ferreira" color="#A8895A" />
            <Avatar size="lg" name="Joana Silva" color="#4A8060" />
            <Avatar size="xl" name="Lucas Pereira" color="#4A6B82" />
            <Avatar size="2xl" name="Maria Santos" color="#B05B7A" />
          </Row>
        </Section>
      ) : null}

      {tab === 'surfaces' ? (
        <Section title="Card">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card variant="flat">
              <p className="font-semibold text-[var(--color-ink)]">Flat</p>
              <p className="text-sm text-[var(--color-ink-muted)]">Sem sombra.</p>
            </Card>
            <Card variant="raised">
              <p className="font-semibold text-[var(--color-ink)]">Raised</p>
              <p className="text-sm text-[var(--color-ink-muted)]">Com shadow-sm.</p>
            </Card>
            <Card variant="interactive" as="button" className="w-full text-left">
              <p className="font-semibold text-[var(--color-ink)]">Interactive</p>
              <p className="text-sm text-[var(--color-ink-muted)]">Hover → shadow-md.</p>
            </Card>
          </div>

          <Subtitle>Modal / Drawer</Subtitle>
          <Row>
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              Abrir Modal
            </Button>
            <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
              Abrir Drawer
            </Button>
          </Row>
          <Modal
            open={modalOpen}
            title="Exemplo de Modal"
            onClose={() => setModalOpen(false)}
            footer={
              <>
                <Button variant="ghost" onClick={() => setModalOpen(false)}>
                  Cancelar
                </Button>
                <Button variant="primary" onClick={() => setModalOpen(false)}>
                  Confirmar
                </Button>
              </>
            }
          >
            <p>Conteúdo do modal com animação zoom-in 180ms + backdrop blur.</p>
            <p className="mt-3">Esc fecha. Click no backdrop também.</p>
          </Modal>
          <Drawer open={drawerOpen} title="Exemplo de Drawer" onClose={() => setDrawerOpen(false)}>
            <p>Drawer com slide-in 180ms da direita.</p>
            <p className="mt-3">Em mobile, ocupa tela inteira (w-full sm:max-w-[480px]).</p>
          </Drawer>
        </Section>
      ) : null}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-serif text-2xl font-semibold text-[var(--color-ink)]">{title}</h2>
      {children}
    </section>
  );
}

function Subtitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mt-4 text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-subtle)]">
      {children}
    </h3>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}
