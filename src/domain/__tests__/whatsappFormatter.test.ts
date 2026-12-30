import { describe, expect, it } from 'vitest';
import { INITIAL_MATCHES, INITIAL_MATCH_PLAYERS, INITIAL_PROFILES } from '@/data/mockData';
import { formatWhatsAppSummary } from '@/domain/whatsappFormatter';

describe('formatWhatsAppSummary', () => {
  const byId = Object.fromEntries(INITIAL_PROFILES.map((p) => [p.id, p]));

  it('formats balanced teams, payment badges, waitlist and financial summary', () => {
    const match = INITIAL_MATCHES[0]; // F7 Next (teams assigned, guest, waitlist)
    const entries = INITIAL_MATCH_PLAYERS.filter((mp) => mp.matchId === match.id);

    const text = formatWhatsAppSummary(match, entries, byId);

    expect(text).toContain('JUEVES 20:30');
    expect(text).toContain('Fútbol 7');
    expect(text).toContain('Bizum: 612 345 678');
    expect(text).toContain('EQUIPO A');
    expect(text).toContain('EQUIPO B');
    expect(text).toContain('Miki (Amigo de Pablo) (Invitado)');
    expect(text).toContain('LISTA DE ESPERA');
    expect(text).toContain('PAGADO');
    expect(text).toContain('AVISADO');
    expect(text).toContain('PENDIENTE');
    expect(text).toContain('Resumen caja');
  });

  it('formats numbered GK and field lists when teams are not yet assigned', () => {
    const match = INITIAL_MATCHES[1]; // F5 Sala (no teams assigned yet)
    const entries = INITIAL_MATCH_PLAYERS.filter((mp) => mp.matchId === match.id);

    const text = formatWhatsAppSummary(match, entries, byId);

    expect(text).toContain('PORTEROS (1/2)');
    expect(text).toContain('TITULARES DE CAMPO (7/8)');
    expect(text).not.toContain('EQUIPO A');
  });
});
