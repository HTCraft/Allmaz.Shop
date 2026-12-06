import { strict as assert } from 'assert';
import { describe, it } from 'node:test';
import {
  fillPlaceholders,
  findPlaceholders,
  hasTodoMarks,
  missingPlaceholders,
} from './placeholders';

describe('подстановки в текстах страниц', () => {
  const values = { phone: '+7 495 000-00-00', email: 'shop@example.com', inn: '', legal_name: null };

  it('подставляет значения, допускает пробелы внутри скобок', () => {
    assert.equal(fillPlaceholders('Звоните {{phone}} или {{ email }}', values), 'Звоните +7 495 000-00-00 или shop@example.com');
  });

  it('пустые, отсутствующие и неизвестные поля заменяются на «—»', () => {
    assert.equal(fillPlaceholders('ИНН {{inn}}, ИП {{legal_name}}, {{unknown_key}}', values), 'ИНН —, ИП —, —');
  });

  it('значение обрезается по пробелам; из одних пробелов считается пустым', () => {
    assert.equal(fillPlaceholders('{{phone}}', { phone: '  +7  ' }), '+7');
    assert.equal(fillPlaceholders('{{phone}}', { phone: '   ' }), '—');
  });

  it('подставленное значение не интерпретируется повторно как подстановка', () => {
    assert.equal(fillPlaceholders('{{phone}}', { phone: '{{email}}', email: 'x@y.ru' }), '{{email}}');
  });

  it('findPlaceholders возвращает ключи без повторов', () => {
    assert.deepEqual(findPlaceholders('{{phone}} {{email}} {{phone}}'), ['phone', 'email']);
    assert.deepEqual(findPlaceholders('без подстановок'), []);
  });

  it('missingPlaceholders показывает, что не заполнено в настройках', () => {
    assert.deepEqual(missingPlaceholders('{{phone}} {{inn}} {{legal_name}}', values), ['inn', 'legal_name']);
  });

  it('пометка «[УКАЖИТЕ» распознаётся', () => {
    assert.equal(hasTodoMarks('Срок: [УКАЖИТЕ: срок]'), true);
    assert.equal(hasTodoMarks('Срок: 3 дня'), false);
  });
});
