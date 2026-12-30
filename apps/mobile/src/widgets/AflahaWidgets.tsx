/**
 * Les trois widgets iOS (écran d'accueil et écran verrouillé).
 *
 * Chaque fonction marquée 'widget' est transformée en texte et exécutée dans l'extension iOS, sans l'app :
 * elle ne peut utiliser que ses paramètres, les composants Expo UI et ce qu'elle déclare elle-même.
 * C'est pour cela que les couleurs sont répétées dans chacune (reprises de `constants/theme.ts`).
 */
import { AccessoryWidgetBackground, HStack, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  fixedSize,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  multilineTextAlignment,
  padding,
  shapes,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, WidgetEnvironment } from 'expo-widgets';

import type { DayRow, DayWidget, FastWidget, PrayerWidget } from '@/lib/widgetTimeline';

/** Sans contenu, le widget demande d'ouvrir l'app : jamais ouverte, ou pas depuis une semaine. */
export type PrayerProps = { prayer?: PrayerWidget };
export type DayProps = { prayer?: PrayerWidget; day?: DayWidget };
export type FastProps = { fast?: FastWidget };

function PriereLayout({ prayer }: PrayerProps, env: WidgetEnvironment) {
  'widget';
  const night = '#0f3d2b';
  const muted = '#b9d7c6';
  const gold = '#f5b54a';
  const white = '#ffffff';
  const family = env.widgetFamily;
  const now = env.date ?? new Date();
  const home = widgetURL('aflaha:///');

  if (family === 'accessoryInline') {
    return <Text modifiers={[containerBackground('#00000000', 'widget'), home]}>{prayer ? `${prayer.name} · ${prayer.hours}` : 'Ouvre Aflaha'}</Text>;
  }
  if (family === 'accessoryCircular') {
    return (
      <ZStack modifiers={[containerBackground('#00000000', 'widget'), home]}>
        <AccessoryWidgetBackground />
        <VStack spacing={0} modifiers={[padding({ horizontal: 5 })]}>
          <Text modifiers={[font({ size: 12, weight: 'bold' }), lineLimit(1), minimumScaleFactor(0.8)]}>
            {prayer ? prayer.name.split(' (')[0] : 'Aflaha'}
          </Text>
          {prayer ? (
            <Text
              timerInterval={{ lower: now, upper: new Date(prayer.until) }}
              countsDown
              modifiers={[
                font({ size: 13 }),
                monospacedDigit(),
                lineLimit(1),
                minimumScaleFactor(0.8),
                multilineTextAlignment('center'),
              ]}
            />
          ) : null}
        </VStack>
      </ZStack>
    );
  }
  if (family === 'accessoryRectangular') {
    return (
      <VStack
        alignment="leading"
        spacing={1}
        modifiers={[frame({ maxWidth: 9999, alignment: 'leading' }), containerBackground('#00000000', 'widget'), home]}>
        <Text modifiers={[font({ size: 16, weight: 'bold' }), lineLimit(1), minimumScaleFactor(0.7)]}>
          {prayer ? prayer.name : 'Aflaha'}
        </Text>
        <Text modifiers={[font({ size: 14 }), lineLimit(1), minimumScaleFactor(0.7)]}>
          {prayer ? prayer.hours : 'Ouvre l’app'}
        </Text>
        {prayer?.next ? (
          <Text modifiers={[font({ size: 14 }), lineLimit(1), minimumScaleFactor(0.7)]}>
            {`Ensuite ${prayer.next.name} ${prayer.next.time}`}
          </Text>
        ) : null}
      </VStack>
    );
  }

  const page = [
    frame({ maxWidth: 9999, maxHeight: 9999, alignment: 'topLeading' }),
    containerBackground(night, 'widget'),
    home,
  ];
  if (!prayer) {
    return (
      <VStack alignment="leading" spacing={6} modifiers={page}>
        <Text modifiers={[font({ size: 20, weight: 'heavy' }), foregroundStyle(white)]}>Aflaha</Text>
        <Text modifiers={[font({ size: 14 }), foregroundStyle(muted)]}>Ouvre l’app pour afficher tes heures de prière.</Text>
      </VStack>
    );
  }
  const until = new Date(prayer.until);
  return (
    <VStack alignment="leading" spacing={2} modifiers={page}>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(gold), lineLimit(1)]}>{prayer.label}</Text>
      <Text modifiers={[font({ size: 25, weight: 'heavy' }), foregroundStyle(white), lineLimit(1), minimumScaleFactor(0.5)]}>
        {prayer.name}
      </Text>
      <Text modifiers={[font({ size: 15 }), monospacedDigit(), foregroundStyle(white), lineLimit(1), minimumScaleFactor(0.7)]}>
        {prayer.hours}
      </Text>
      <Spacer minLength={2} />
      <HStack spacing={4}>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(muted), lineLimit(1)]}>{prayer.countdownLabel}</Text>
        <Text
          timerInterval={{ lower: now, upper: until }}
          countsDown
          modifiers={[
            font({ size: 13, weight: 'semibold' }),
            monospacedDigit(),
            foregroundStyle(white),
            lineLimit(1),
            multilineTextAlignment('leading'),
          ]}
        />
      </HStack>
      {prayer.next ? (
        <Text modifiers={[font({ size: 13 }), monospacedDigit(), foregroundStyle(muted), lineLimit(1), minimumScaleFactor(0.6)]}>
          {`Ensuite ${prayer.next.name} ${prayer.next.time}`}
        </Text>
      ) : null}
    </VStack>
  );
}

function JourneeLayout({ prayer, day }: DayProps, env: WidgetEnvironment) {
  'widget';
  const dark = env.colorScheme === 'dark';
  const page = dark ? '#0f3d2b' : '#ffffff';
  const text = dark ? '#ffffff' : '#1d1d1d';
  const muted = dark ? '#b9d7c6' : '#5f5f5f';
  const accent = dark ? '#f5b54a' : '#027a30';
  const now = env.date ?? new Date();

  // Écran verrouillé : iOS impose sa couleur et assombrit l'écran au repos. Les heures restent donc grandes,
  // sans réduction automatique ni transparence ; la prière en cours (ou la prochaine) est en gras.
  if (env.widgetFamily === 'accessoryRectangular') {
    const frameRect = [
      frame({ maxWidth: 9999, alignment: 'leading' }),
      containerBackground('#00000000', 'widget'),
      widgetURL('aflaha:///'),
    ];
    if (!prayer || !day) {
      return (
        <VStack alignment="leading" spacing={1} modifiers={frameRect}>
          <Text modifiers={[font({ size: 16, weight: 'bold' }), lineLimit(1)]}>Aflaha</Text>
          <Text modifiers={[font({ size: 14 }), lineLimit(1)]}>Ouvre l’app</Text>
        </VStack>
      );
    }
    const running = day.rows.some((row) => row.state === 'current');
    const cells = day.rows.map((row) => ({
      label: row.name.slice(0, 3),
      time: row.time,
      bold: row.state === (running ? 'current' : 'next'),
    }));
    // Sixième case : la fin de la prière en cours.
    if (running) cells.push({ label: 'Fin', time: prayer.hours.split(' – ')[1], bold: true });
    return (
      <HStack alignment="top" spacing={4} modifiers={frameRect}>
        {[cells.slice(0, 3), cells.slice(3)].map((column) => (
          <VStack
            key={column[0].label}
            alignment="leading"
            spacing={1}
            modifiers={[frame({ maxWidth: 9999, alignment: 'leading' })]}>
            {column.map((cell) => (
              <HStack key={cell.label} spacing={3}>
                <Text
                  modifiers={[
                    font({ size: 14, weight: cell.bold ? 'heavy' : 'medium' }),
                    lineLimit(1),
                    frame({ width: 28, alignment: 'leading' }),
                  ]}>
                  {cell.label}
                </Text>
                <Text
                  modifiers={[
                    font({ size: 14, weight: cell.bold ? 'heavy' : 'medium' }),
                    monospacedDigit(),
                    lineLimit(1),
                    fixedSize(),
                  ]}>
                  {cell.time}
                </Text>
              </HStack>
            ))}
          </VStack>
        ))}
      </HStack>
    );
  }

  const root = [
    frame({ maxWidth: 9999, maxHeight: 9999, alignment: 'topLeading' }),
    containerBackground(page, 'widget'),
    widgetURL('aflaha:///'),
  ];

  if (!prayer || !day) {
    return (
      <VStack alignment="leading" spacing={6} modifiers={root}>
        <Text modifiers={[font({ size: 20, weight: 'heavy' }), foregroundStyle(text)]}>Aflaha</Text>
        <Text modifiers={[font({ size: 14 }), foregroundStyle(muted)]}>Ouvre l’app pour afficher tes heures de prière.</Text>
      </VStack>
    );
  }

  const until = new Date(prayer.until);
  const header = (
    <HStack alignment="top" spacing={8}>
      <VStack alignment="leading" spacing={1}>
        <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(accent), lineLimit(1)]}>{prayer.label}</Text>
        <Text modifiers={[font({ size: 20, weight: 'heavy' }), foregroundStyle(text), lineLimit(1), minimumScaleFactor(0.6)]}>
          {prayer.name}
        </Text>
      </VStack>
      <Spacer minLength={4} />
      <VStack alignment="trailing" spacing={1}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), monospacedDigit(), foregroundStyle(text), lineLimit(1)]}>
          {prayer.hours}
        </Text>
        <HStack spacing={4}>
          <Text modifiers={[font({ size: 13 }), foregroundStyle(muted), lineLimit(1)]}>{prayer.countdownLabel}</Text>
          <Text
            timerInterval={{ lower: now, upper: until }}
            countsDown
            modifiers={[
              font({ size: 13 }),
              monospacedDigit(),
              foregroundStyle(muted),
              lineLimit(1),
              multilineTextAlignment('trailing'),
              frame({ width: 58, alignment: 'trailing' }),
            ]}
          />
        </HStack>
      </VStack>
    </HStack>
  );

  const nameColor = (row: DayRow) => (row.state === 'current' ? '#ffffff' : row.state === 'past' ? muted : text);
  const weight = (row: DayRow) => (row.state === 'current' || row.state === 'next' ? 'bold' : 'regular');
  const pill = (row: DayRow) =>
    row.state === 'current' ? [background('#027a30', shapes.roundedRectangle({ cornerRadius: 10 }))] : [];

  if (env.widgetFamily === 'systemLarge') {
    return (
      <VStack alignment="leading" spacing={4} modifiers={root}>
        {header}
        <Text modifiers={[font({ size: 13 }), foregroundStyle(muted), padding({ top: 6 })]}>{day.title ?? 'Aujourd’hui'}</Text>
        {day.rows.map((row) => (
          <HStack key={row.id} spacing={8} modifiers={[padding({ horizontal: 10, vertical: 9 }), ...pill(row)]}>
            <Text modifiers={[font({ size: 17, weight: weight(row) }), foregroundStyle(nameColor(row)), lineLimit(1)]}>
              {row.name}
            </Text>
            <Spacer minLength={4} />
            <Text modifiers={[font({ size: 16 }), monospacedDigit(), foregroundStyle(nameColor(row)), lineLimit(1)]}>
              {row.hours}
            </Text>
          </HStack>
        ))}
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={0} modifiers={root}>
      {header}
      <Spacer minLength={6} />
      {day.title ? <Text modifiers={[font({ size: 12 }), foregroundStyle(muted), lineLimit(1)]}>{day.title}</Text> : null}
      <HStack spacing={2}>
        {day.rows.map((row) => (
          <VStack
            key={row.id}
            spacing={3}
            modifiers={[padding({ vertical: 7, horizontal: 2 }), frame({ maxWidth: 9999 }), ...pill(row)]}>
            <Text
              modifiers={[
                font({ size: 12, weight: weight(row) }),
                foregroundStyle(nameColor(row)),
                lineLimit(1),
                minimumScaleFactor(0.7),
              ]}>
              {row.name}
            </Text>
            <Text
              modifiers={[
                font({ size: 15, weight: weight(row) }),
                monospacedDigit(),
                foregroundStyle(nameColor(row)),
                lineLimit(1),
                minimumScaleFactor(0.7),
              ]}>
              {row.time}
            </Text>
          </VStack>
        ))}
      </HStack>
    </VStack>
  );
}

function JeuneLayout({ fast }: FastProps, env: WidgetEnvironment) {
  'widget';
  const night = '#0f3d2b';
  const muted = '#b9d7c6';
  const gold = '#f5b54a';
  const white = '#ffffff';
  const now = env.date ?? new Date();
  const url = widgetURL(fast ? `aflaha:///${fast.page}` : 'aflaha:///');

  if (env.widgetFamily === 'accessoryRectangular') {
    return (
      <VStack
        alignment="leading"
        spacing={1}
        modifiers={[frame({ maxWidth: 9999, alignment: 'leading' }), containerBackground('#00000000', 'widget'), url]}>
        <Text modifiers={[font({ size: 13 }), lineLimit(1), minimumScaleFactor(0.7)]}>{fast ? fast.label : 'Aflaha'}</Text>
        <Text modifiers={[font({ size: 16, weight: 'bold' }), lineLimit(1), minimumScaleFactor(0.6)]}>
          {fast ? (fast.time ? `${fast.title} ${fast.time}` : fast.title) : 'Ouvre l’app'}
        </Text>
        {fast?.detail ? <Text modifiers={[font({ size: 13 }), lineLimit(1), minimumScaleFactor(0.7)]}>{fast.detail}</Text> : null}
      </VStack>
    );
  }

  const root = [
    frame({ maxWidth: 9999, maxHeight: 9999, alignment: 'topLeading' }),
    containerBackground(night, 'widget'),
    url,
  ];
  if (!fast) {
    return (
      <VStack alignment="leading" spacing={6} modifiers={root}>
        <Text modifiers={[font({ size: 20, weight: 'heavy' }), foregroundStyle(white)]}>Aflaha</Text>
        <Text modifiers={[font({ size: 14 }), foregroundStyle(muted)]}>Ouvre l’app pour suivre ton jeûne et Ramadan.</Text>
      </VStack>
    );
  }

  const until = fast.until ? new Date(fast.until) : null;
  return (
    <VStack alignment="leading" spacing={2} modifiers={root}>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(gold), lineLimit(1), minimumScaleFactor(0.7)]}>
        {fast.label}
      </Text>
      <Text
        modifiers={[
          font({ size: fast.time ? 15 : 22, weight: fast.time ? 'regular' : 'heavy' }),
          foregroundStyle(white),
          lineLimit(fast.time ? 1 : 2),
          minimumScaleFactor(0.6),
        ]}>
        {fast.title}
      </Text>
      {fast.time ? (
        <Text modifiers={[font({ size: 32, weight: 'heavy' }), monospacedDigit(), foregroundStyle(white), lineLimit(1)]}>
          {fast.time}
        </Text>
      ) : null}
      <Spacer minLength={2} />
      {until ? (
        <HStack spacing={4}>
          <Text modifiers={[font({ size: 13 }), foregroundStyle(muted)]}>Dans</Text>
          <Text
            timerInterval={{ lower: now, upper: until }}
            countsDown
            modifiers={[
              font({ size: 13, weight: 'semibold' }),
              monospacedDigit(),
              foregroundStyle(white),
              lineLimit(1),
              multilineTextAlignment('leading'),
            ]}
          />
        </HStack>
      ) : null}
      {fast.detail ? (
        <Text modifiers={[font({ size: 13 }), foregroundStyle(muted), lineLimit(1), minimumScaleFactor(0.7)]}>{fast.detail}</Text>
      ) : null}
    </VStack>
  );
}

// Les noms doivent être ceux du plugin `expo-widgets` dans app.json.
export const PriereWidget = createWidget<PrayerProps>('PriereWidget', PriereLayout, {});
export const JourneeWidget = createWidget<DayProps>('JourneeWidget', JourneeLayout, {});
export const JeuneWidget = createWidget<FastProps>('JeuneWidget', JeuneLayout, {});
