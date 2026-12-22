import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sameFamily, OWN_WORDS } from '../js/family.js';

const yes = [
  'HELP HELPS', 'HELPED HELP', 'WRITE WRITES', 'WRITE WRITER', 'WRITES WRITER', 'WRITING WRITE', 'WRITTEN WRITE',
  'WRITERS WRITE', 'LETTERS LETTER', 'CANDLE CANDLES', 'CANDY CANDIES', 'CARRIED CARRY', 'HAPPIER HAPPY', 'HAPPILY HAPPY',
  'TAKE TAKES', 'TAKEN TAKE', 'TAKING TAKES', 'STOP STOPPED', 'STOPPING STOPS', 'BIG BIGGER', 'BIGGEST BIG',
  'NOTE NOTED', 'NOTES NOTED', 'HAT HATS', 'HAT HATTED', 'HATE HATED', 'PLAY PLAYER', 'SAD SADLY', 'HAIR HAIRY',
  'COLD COLDEST', 'NEAR NEARLY', 'NEAR NEAREST', 'FAIR FAIREST', 'HIGH HIGHEST', 'BARK BARKING', 'HUNT HUNTING',
  'CHAT CHATTER', 'SMOKE SMOKY', 'SUN SUNNY', 'SAND SANDY', 'GIVEN GIVE', 'EATEN EAT', 'BOX BOXES', 'WISH WISHES',
  'LEAF LEAVES', 'OPEN OPENED', 'OPENING OPEN', 'TIE TIED', 'TIRE TIRED', 'GENTLE GENTLY', 'FULL FULLY', 'TRAVEL TRAVELLED',
  'LOVELY LOVE', 'DYING DIE', 'LIGHT LIGHTS', 'EIGHT EIGHTH', 'NINE NINTH', 'NOSE NOSEY', 'DANCER DANCES', 'LOW LOWER', 'AGE AGED'
];
const no = [
  'EAR EARN', 'PEA PEAR', 'CAR CARD', 'TEA TEAR', 'HAT HATED', 'RAT RATED', 'TAP TAPED', 'NOT NOTED', 'STAR STARED',
  'STAR STARING', 'RAT RATING', 'PIN PINES', 'CUB CUBES', 'TUB TUBES', 'CAN CANES', 'ROB ROBES', 'MAT MATES', 'RAT RATES',
  'NOD NODES', 'KIT KITES', 'NOT NOTES', 'PLUM PLUMES', 'TIM TIMER', 'FLOW FLOWER', 'SHOW SHOWER', 'LAY LAYER', 'RAFT RAFTER',
  'POST POSTER', 'COVE COVER', 'LIVE LIVER', 'SEE SEED', 'FEE FEED', 'HER HERD', 'SHE SHED', 'NEW NEWS', 'EAST EASTER',
  'MAST MASTER', 'LET LETTER', 'LIT LITTER', 'ARM ARMY', 'PART PARTY', 'LAD LADY', 'READ READY', 'EAR EARLY', 'WEAR WEARY',
  'ATE EAT', 'TOOK TAKE', 'WROTE WRITE', 'FOR FOREST', 'SUM SUMMER', 'BUT BUTTER', 'OFF OFFER', 'NUMB NUMBER', 'CAR CARRY',
  'BEE BEER', 'CARE CART', 'LAMP LAMB', 'BAT BATH', 'HELP HELM', 'TOP TOPIC', 'CHAIR CHAIN', 'GROWN GROWL', 'STORE STORY',
  'APPLE APPLY', 'TIDE TIDY', 'MAN MANY', 'TIN TINY', 'PEN PENNY', 'BADGE BADGER', 'PIE PIER', 'CHEER CHEST', 'KIND KINDLE', 'COOK COOKIES', 'QUEST QUERY', 'FAME FAMILY', 'SOLD SOLDIER'
];

test('same family', () => {
  for (const p of yes) { const [a, b] = p.split(' '); assert.ok(sameFamily(a, b), p); assert.ok(sameFamily(b, a), p + ' (reversed)'); }
});
test('not the same family', () => {
  for (const p of no) { const [a, b] = p.split(' '); assert.ok(!sameFamily(a, b), p); assert.ok(!sameFamily(b, a), p + ' (reversed)'); }
});
test('a word is not its own family, and case does not matter', () => {
  assert.equal(sameFamily('HELP', 'HELP'), false);
  assert.equal(sameFamily('help', 'Helps'), true);
});
test('own words have no stem but keep their plural', () => {
  assert.ok(OWN_WORDS.has('FLOWER'));
  assert.equal(sameFamily('FLOWERS', 'FLOWER'), true);
  assert.equal(sameFamily('FLOWERS', 'FLOW'), false);
});
