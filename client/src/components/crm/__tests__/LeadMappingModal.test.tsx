import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import LeadMappingModal from '../LeadMappingModal';

// Mock the UI components
vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open }: { children: React.ReactNode; open: boolean }) => 
    open ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="dialog-content">{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="dialog-header">{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => 
    <h2 data-testid="dialog-title">{children}</h2>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => 
    <p data-testid="dialog-description">{children}</p>,
}));

vi.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => 
    <button data-testid="button" onClick={onClick}>{children}</button>,
}));

vi.mock('@/components/ui/tabs', () => ({
  Tabs: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="tabs">{children}</div>,
  TabsList: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="tabs-list">{children}</div>,
  TabsTrigger: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="tabs-trigger">{children}</div>,
  TabsContent: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="tabs-content">{children}</div>,
}));

describe('LeadMappingModal', () => {
  it('renders empty state when no team members provided', () => {
    render(
      <LeadMappingModal
        leads={[]}
        teamMembers={[]}
        isOpen={true}
        onClose={() => {}}
      />
    );

    expect(screen.getByTestId('dialog')).toBeInTheDocument();
    expect(screen.getByText('Lead Assignment Mapping')).toBeInTheDocument();
    expect(screen.getByText('No team members found. Please add team members first to use the lead mapping system.')).toBeInTheDocument();
  });

  it('renders with team members', () => {
    const mockTeamMembers = [
      {
        id: '1',
        name: 'John Doe',
        username: 'johndoe',
        email: 'john@example.com',
        role: 'employee' as const,
      }
    ];

    render(
      <LeadMappingModal
        leads={[]}
        teamMembers={mockTeamMembers}
        isOpen={true}
        onClose={() => {}}
      />
    );

    expect(screen.getByTestId('dialog')).toBeInTheDocument();
    expect(screen.getByText('Lead Assignment Mapping & Control')).toBeInTheDocument();
  });

  it('handles undefined team members gracefully', () => {
    render(
      <LeadMappingModal
        leads={[]}
        teamMembers={undefined as any}
        isOpen={true}
        onClose={() => {}}
      />
    );

    expect(screen.getByTestId('dialog')).toBeInTheDocument();
    expect(screen.getByText('No team members found. Please add team members first to use the lead mapping system.')).toBeInTheDocument();
  });
});
