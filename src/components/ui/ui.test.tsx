import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import {
  Button,
  IconButton,
  Input,
  Textarea,
  Select,
  Modal,
  Drawer,
  Card,
  Badge,
  Chip,
  Avatar,
  Tabs,
} from './index';

expect.extend(toHaveNoViolations);

describe('Button', () => {
  it('renders children and triggers onClick', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click me</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Click me' }));
    expect(onClick).toHaveBeenCalled();
  });

  it('renders each variant', () => {
    for (const variant of ['primary', 'secondary', 'ghost', 'danger', 'link'] as const) {
      const { unmount } = render(<Button variant={variant}>x</Button>);
      expect(screen.getByRole('button', { name: 'x' })).toBeInTheDocument();
      unmount();
    }
  });

  it('disables when loading', () => {
    render(<Button loading>Saving</Button>);
    const btn = screen.getByRole('button');
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Button>Save</Button>);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('IconButton', () => {
  it('requires aria-label', () => {
    render(
      <IconButton aria-label="Close">
        <span>X</span>
      </IconButton>,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <IconButton aria-label="Close">
        <span>X</span>
      </IconButton>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Input', () => {
  it('binds label to input', () => {
    render(<Input label="Email" placeholder="you@example.com" />);
    const input = screen.getByLabelText('Email');
    expect(input).toBeInTheDocument();
  });

  it('shows error message with aria-invalid', () => {
    render(<Input label="Title" error="Required" defaultValue="" />);
    const input = screen.getByLabelText('Title');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Required')).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Input label="Email" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Textarea', () => {
  it('renders with label', () => {
    render(<Textarea label="Notes" />);
    expect(screen.getByLabelText('Notes')).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Textarea label="Notes" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Select', () => {
  it('binds label and emits change', () => {
    const onChange = vi.fn();
    render(
      <Select label="Genre" defaultValue="b" onChange={onChange}>
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>,
    );
    const select = screen.getByLabelText('Genre');
    fireEvent.change(select, { target: { value: 'a' } });
    expect(onChange).toHaveBeenCalled();
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Select label="Genre" defaultValue="a">
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Modal', () => {
  it('renders title and footer when open', () => {
    render(
      <Modal open title="Test modal" onClose={() => {}} footer={<button>OK</button>}>
        Body
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: 'Test modal' })).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'OK' })).toBeInTheDocument();
  });

  it('closes on Escape', () => {
    const onClose = vi.fn();
    render(
      <Modal open title="x" onClose={onClose}>
        body
      </Modal>,
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('does not render when closed', () => {
    render(
      <Modal open={false} title="x" onClose={() => {}}>
        body
      </Modal>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Modal open title="Edit" onClose={() => {}}>
        <p>Hello</p>
      </Modal>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Drawer', () => {
  it('renders title', () => {
    render(
      <Drawer open title="Edit scene" onClose={() => {}}>
        body
      </Drawer>,
    );
    expect(screen.getByRole('dialog', { name: 'Edit scene' })).toBeInTheDocument();
  });

  it('closes on Escape', () => {
    const onClose = vi.fn();
    render(
      <Drawer open title="x" onClose={onClose}>
        body
      </Drawer>,
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('accepts legacy `width` prop', () => {
    render(
      <Drawer open title="x" onClose={() => {}} width="lg">
        body
      </Drawer>,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('Card', () => {
  it('renders as button when interactive', () => {
    render(
      <Card as="button" variant="interactive">
        Click me
      </Card>,
    );
    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Card>Body</Card>);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Badge', () => {
  it('renders label', () => {
    render(<Badge variant="success">Saved</Badge>);
    expect(screen.getByText('Saved')).toBeInTheDocument();
  });

  it('renders dot variant', () => {
    const { container } = render(<Badge variant="danger" dot aria-label="online" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el).toBeInTheDocument();
    expect(el.getAttribute('aria-label')).toBe('online');
  });
});

describe('Chip', () => {
  it('fires onClick and onRemove', () => {
    const onClick = vi.fn();
    const onRemove = vi.fn();
    render(
      <Chip onClick={onClick} onRemove={onRemove} removeLabel="Remover tema">
        Aventura
      </Chip>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Aventura/ }));
    expect(onClick).toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('Remover tema'));
    expect(onRemove).toHaveBeenCalled();
  });
});

describe('Avatar', () => {
  it('renders initials from name', () => {
    render(<Avatar name="Caio Ferreira" />);
    expect(screen.getByText('CF')).toBeInTheDocument();
  });

  it('uses image when src provided', () => {
    const { container } = render(<Avatar name="x" src="data:image/png;base64,iVB" />);
    expect(container.querySelector('img')).not.toBeNull();
  });
});

describe('Tabs', () => {
  it('emits onChange on click', () => {
    const onChange = vi.fn();
    render(
      <Tabs
        items={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
        value="a"
        onChange={onChange}
        ariaLabel="Sections"
      />,
    );
    fireEvent.click(screen.getByRole('tab', { name: 'B' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('arrow keys navigate', () => {
    const onChange = vi.fn();
    render(
      <Tabs
        items={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
        value="a"
        onChange={onChange}
        ariaLabel="x"
      />,
    );
    const a = screen.getByRole('tab', { name: 'A' });
    fireEvent.keyDown(a, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Tabs
        items={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
        value="a"
        onChange={() => {}}
        ariaLabel="x"
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
