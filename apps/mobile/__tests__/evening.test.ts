import { describe, expect, it } from '@jest/globals';

import { eveningSummary, eveningText, eveningTitle } from '../src/lib/evening';
import type { DayLog } from '../src/lib/streaks';

const all: DayLog = { fadjr: 'on_time', tisbar: 'on_time', takussan: 'on_time', timis: 'on_time', guewe: 'on_time' };
const excused: DayLog = { fadjr: 'excused', tisbar: 'excused', takussan: 'excused', timis: 'excused', guewe: 'excused' };
const say = (day: DayLog | undefined) => {
  const s = eveningSummary(day);
  return [eveningTitle(s), eveningText(s, 'wolof')];
};

describe('résumé du soir', () => {
  it('cinq sur cinq, à l’heure ou avec un retard', () => {
    expect(say(all)).toEqual(['Cinq prières sur cinq', 'Al hamdoulillah. Toutes à l’heure aujourd’hui.']);
    expect(say({ ...all, timis: 'late' })).toEqual(['Cinq prières sur cinq', 'Al hamdoulillah.']);
  });

  it('nomme les prières qui restent à indiquer', () => {
    expect(say({ ...all, takussan: undefined })).toEqual([
      'Quatre prières sur cinq',
      'Il reste Takussan, pas encore indiquée.',
    ]);
    expect(say({ fadjr: 'on_time', tisbar: 'late', takussan: 'on_time' })[1]).toBe(
      'Il reste Timis et Guéwé, pas encore indiquées.',
    );
    expect(say(undefined)[0]).toBe('Où en est ta journée ?');
  });

  it('reste doux quand une prière a manqué', () => {
    expect(say({ ...all, fadjr: 'missed' })[1]).toBe('Fadjr a manqué. Demain est un nouveau jour.');
  });

  it('une dispense n’est pas un manque', () => {
    expect(say(excused)).toEqual(['Journée dispensée', 'Ta série est en pause, elle n’est pas cassée.']);
    expect(say({ ...all, guewe: 'excused' })[0]).toBe('Ta journée est complète');
  });
});
