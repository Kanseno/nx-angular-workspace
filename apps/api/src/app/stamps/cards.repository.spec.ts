import { DatabaseSync } from 'node:sqlite';
import { CardsRepository } from './cards.repository';

const TOKEN = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

describe('CardsRepository', () => {
  let db: DatabaseSync;
  let cards: CardsRepository;

  beforeEach(() => {
    db = new DatabaseSync(':memory:');
    cards = new CardsRepository(db);
  });

  afterEach(() => db.close());

  it('renvoie null pour un token inconnu', () => {
    expect(cards.find(TOKEN)).toBeNull();
  });

  it('enregistre puis relit une carte', () => {
    cards.save({
      token: TOKEN,
      merchantId: 'fournil',
      stamps: 2,
      googleWallet: false,
    });

    expect(cards.find(TOKEN)).toEqual({
      token: TOKEN,
      merchantId: 'fournil',
      stamps: 2,
      googleWallet: false,
    });
  });

  it('met à jour les coches d’une carte existante', () => {
    const card = {
      token: TOKEN,
      merchantId: 'fournil',
      stamps: 2,
      googleWallet: false,
    };
    cards.save(card);
    cards.save({ ...card, stamps: 5 });

    expect(cards.find(TOKEN)?.stamps).toBe(5);
  });

  it('liste seulement les cartes marquées Google Wallet', () => {
    cards.save({
      token: TOKEN,
      merchantId: 'fournil',
      stamps: 2,
      googleWallet: false,
    });
    cards.save({
      token: OTHER,
      merchantId: 'fournil',
      stamps: 3,
      googleWallet: false,
    });

    cards.markGoogleWallet(OTHER);

    expect(cards.findWithGoogleWallet()).toEqual([
      { token: OTHER, merchantId: 'fournil', stamps: 3, googleWallet: true },
    ]);
    expect(cards.find(TOKEN)?.googleWallet).toBe(false);
  });

  it('ne perd pas le marquage Google Wallet lors d’un save', () => {
    const card = {
      token: TOKEN,
      merchantId: 'fournil',
      stamps: 2,
      googleWallet: false,
    };
    cards.save(card);
    cards.markGoogleWallet(TOKEN);
    cards.save({ ...card, stamps: 4 });

    expect(cards.find(TOKEN)).toMatchObject({ stamps: 4, googleWallet: true });
  });
});
