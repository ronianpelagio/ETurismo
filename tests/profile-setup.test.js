const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const test = require('node:test');

const pendingProfile = readFileSync(
  'src/features/auth/services/pendingProfile.ts',
  'utf8',
);
const signUp = readFileSync('src/screens/auth/SignUp.tsx', 'utf8');
const migration = readFileSync('sql/user_profile_setup.sql', 'utf8');

test('uploads avatars only under the authenticated user folder', () => {
  assert.match(pendingProfile, /const objectPath = `\$\{userId\}\/avatar\.jpg`/);
  assert.match(pendingProfile, /\.from\('profile-pictures'\)/);
  assert.match(pendingProfile, /profile_picture: profilePictureUrl/);
});

test('signup stores the complete location hierarchy', () => {
  assert.match(signUp, /country: location\.country/);
  assert.match(signUp, /province:[\s\S]*location\.province\?\.name/);
  assert.match(signUp, /city:[\s\S]*location\.city\?\.name/);
  assert.match(signUp, /barangay:[\s\S]*location\.barangay\?\.name/);

  for (const field of ['country', 'province', 'city', 'barangay']) {
    assert.match(migration, new RegExp(`add column if not exists ${field} text`));
  }
});

test('signup age is capped at 100 in the form and database', () => {
  assert.match(signUp, /n < 1 \|\| n > 100/);
  assert.match(signUp, /maxLength=\{3\}/);
  assert.match(migration, /check \(age is null or age between 1 and 100\) not valid/i);
});

test('location picker loads the selectable Philippine location hierarchy', () => {
  const locationFields = readFileSync(
    'src/features/auth/components/LocationFields.tsx',
    'utf8',
  );
  const locationsService = readFileSync(
    'src/features/auth/services/philippineLocations.ts',
    'utf8',
  );

  assert.match(locationFields, /getProvinces\(\)/);
  assert.match(locationFields, /getCitiesMunicipalities\(value\.province\.code\)/);
  assert.match(locationFields, /getBarangays\(value\.city\.code\)/);
  assert.match(locationsService, /export async function getProvinces/);
  assert.match(locationsService, /export function getCitiesMunicipalities/);
  assert.match(locationsService, /export function getBarangays/);
});

test('open modal locks tab swiping until the modal is closed', () => {
  const tabNavigator = readFileSync('src/navigation/TabNavigator.tsx', 'utf8');
  const qrScanner = readFileSync('src/screens/main/QRScanner.tsx', 'utf8');

  assert.match(tabNavigator, /scrollEnabled=\{!mapOpen && !modalOpen\}/);
  assert.match(tabNavigator, /if \(mapOpen \|\| modalOpen\) return;/);
  assert.match(tabNavigator, /onModalVisibilityChange=\{setModalOpen\}/);
  assert.match(qrScanner, /onModalVisibilityChange\?\.\(hasOpenModal\)/);
});

test('tour feedback is prompted after an artifact detail is dismissed until submitted', () => {
  const qrScanner = readFileSync('src/screens/main/QRScanner.tsx', 'utf8');

  assert.match(
    qrScanner,
    /if \(!alreadySubmittedFeedbackRef\.current\) \{\s*setShowFeedback\(true\);\s*return;\s*\}/,
  );
  assert.match(qrScanner, /resumeAfterRating\(scanAgain\)/);
  assert.doesNotMatch(qrScanner, /TOUR_FEEDBACK_ARTIFACT_THRESHOLD/);
});

test('Home audio narration does not display unsynced word markers', () => {
  const home = readFileSync('src/screens/main/Home.tsx', 'utf8');

  assert.doesNotMatch(home, /HighlightedText|highlightedIndex|audioWords/);
  assert.match(home, /<Text style=\{styles\.modalDesc\}>[\s\S]*?fullDesc/);
});

test('avatar storage policies restrict writes to the authenticated user folder', () => {
  assert.match(migration, /to authenticated/);
  assert.match(migration, /\(storage\.foldername\(name\)\)\[1\] = \(select auth\.uid\(\)\)::text/);
  assert.match(migration, /file_size_limit[\s\S]*5242880/);
});
