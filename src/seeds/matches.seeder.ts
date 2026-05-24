import { faker } from '@faker-js/faker';
import { MessageType } from '../generated/prisma';
import type { SeedTask } from './types';
import { DEMO_EMAIL_DOMAIN, DEMO_FEMALE_EMAILS, DEMO_MALE_EMAILS } from './users.seeder';

type ConversationMessage = {
  fromFemale: boolean; // true = sent by the female user in this pair
  content: string;
  type?: MessageType;
};

// 15 match pairs with realistic Habesha dating-app conversations.
// Each entry: [femaleEmail, maleEmail, messages[]]
const MATCH_DEFINITIONS: Array<{
  femaleEmail: string;
  maleEmail: string;
  messages: ConversationMessage[];
}> = [
  {
    femaleEmail: DEMO_FEMALE_EMAILS[0], // Tigist
    maleEmail: DEMO_MALE_EMAILS[0], // Dawit
    messages: [
      {
        fromFemale: false,
        content: 'Selam Tigist! I loved your profile — the coffee ceremony photo is beautiful.',
      },
      { fromFemale: true, content: 'Thank you! Are you into coffee ceremonies too?' },
      {
        fromFemale: false,
        content: 'My mum hosts one every Sunday. It is my favourite tradition honestly.',
      },
      { fromFemale: true, content: 'Same! Where in London are you based?' },
      { fromFemale: false, content: 'Canary Wharf area, you?' },
      { fromFemale: true, content: 'Hackney! We should grab a coffee sometime ☕' },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[0], // Tigist
    maleEmail: DEMO_MALE_EMAILS[1], // Abel
    messages: [
      {
        fromFemale: false,
        content: 'Hey Tigist! I see you are a Software Engineer too — what stack do you work with?',
      },
      { fromFemale: true, content: 'Mostly TypeScript and Node. You?' },
      { fromFemale: false, content: 'Same! Small world. Do you work in London?' },
      { fromFemale: true, content: 'Yes, fintech startup in Shoreditch.' },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[1], // Meron
    maleEmail: DEMO_MALE_EMAILS[0], // Dawit
    messages: [
      { fromFemale: true, content: 'Selam Dawit! Love that you are into community events too.' },
      {
        fromFemale: false,
        content:
          'Selam! Yes, I help organise the Habesha meetups here in London. Do you have something like that in Toronto?',
      },
      {
        fromFemale: true,
        content:
          'Absolutely — we have a huge community here actually. Ethiopian New Year is the best.',
      },
      { fromFemale: false, content: 'I can imagine! I have always wanted to visit Canada.' },
      { fromFemale: true, content: 'You should come for Enkutatash 😄' },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[1], // Meron
    maleEmail: DEMO_MALE_EMAILS[3], // Yonas
    messages: [
      { fromFemale: false, content: 'Selam Meron! Your bio really resonated with me.' },
      { fromFemale: true, content: 'Aw, which part?' },
      { fromFemale: false, content: '"Family is everything" — that says it all.' },
      {
        fromFemale: true,
        content: 'Yes, I think values alignment is the most important thing in a relationship.',
      },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[2], // Hana
    maleEmail: DEMO_MALE_EMAILS[2], // Samuel
    messages: [
      { fromFemale: false, content: 'Hey Hana! I see you work in tech too — what do you do?' },
      { fromFemale: true, content: 'Product manager at a startup in NY. You?' },
      {
        fromFemale: false,
        content:
          'Doctor at Mount Sinai. Very different worlds but I love meeting people outside medicine.',
      },
      { fromFemale: true, content: 'That is impressive! Long shifts must be tough.' },
      {
        fromFemale: false,
        content: 'They are, but injera at the end of the day fixes everything 😄',
      },
      { fromFemale: true, content: 'Ha! Injera is the cure for everything honestly.' },
      {
        fromFemale: false,
        content:
          'Would you want to meet up sometime? There is a great Ethiopian place near the park.',
      },
      { fromFemale: true, content: 'I would love that! Saturday works for me.' },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[2], // Hana
    maleEmail: DEMO_MALE_EMAILS[4], // Daniel
    messages: [
      {
        fromFemale: false,
        content: 'Selam Hana! Stockholm to New York is a long distance but I love your energy.',
      },
      {
        fromFemale: true,
        content: 'Ha, long distance is tough but never say never 😄 What do you do in Stockholm?',
      },
      {
        fromFemale: false,
        content: 'Accountant at a big firm. Moving to NY has been on my mind actually.',
      },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[3], // Selam
    maleEmail: DEMO_MALE_EMAILS[1], // Abel
    messages: [
      {
        fromFemale: true,
        content: 'Selam Abel! I loved your profile, especially the part about valuing loyalty.',
      },
      {
        fromFemale: false,
        content:
          'Thank you Selam! That is truly the foundation for me. What do you do in Stockholm?',
      },
      {
        fromFemale: true,
        content: 'I am a lawyer here, specialising in immigration law actually.',
      },
      {
        fromFemale: false,
        content: 'Wow that is meaningful work. Do you help many Habesha families?',
      },
      { fromFemale: true, content: 'Yes quite a few. It is rewarding. Are you religious?' },
      { fromFemale: false, content: 'Ethiopian Orthodox, attending church every Sunday. You?' },
      { fromFemale: true, content: 'Same! That is actually really important to me in a partner.' },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[3], // Selam
    maleEmail: DEMO_MALE_EMAILS[3], // Yonas
    messages: [
      { fromFemale: false, content: 'Hey Selam! A lawyer in Stockholm — you must be very smart.' },
      {
        fromFemale: true,
        content: '😄 Thank you! And a teacher in New York — patience must be your superpower.',
      },
      { fromFemale: false, content: 'Ha! Kids teach you more than you teach them honestly.' },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[4], // Eden
    maleEmail: DEMO_MALE_EMAILS[4], // Daniel
    messages: [
      {
        fromFemale: false,
        content: 'Selam Eden! Your bio says you are community-oriented — I love that.',
      },
      {
        fromFemale: true,
        content:
          'Yes! I organise habesha youth events in Oslo. Are you involved in the Stockholm community?',
      },
      {
        fromFemale: false,
        content: 'Very much so. We should collaborate on something across cities 😄',
      },
      { fromFemale: true, content: 'I am here for that idea!' },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[5], // Ruth
    maleEmail: DEMO_MALE_EMAILS[5], // Bereket
    messages: [
      { fromFemale: false, content: 'Selam Ruth! Fellow Oslo resident, nice to see you on here.' },
      { fromFemale: true, content: 'Selam! Small community here ha 😄' },
      {
        fromFemale: false,
        content:
          'Exactly, I was surprised too. Have you been to the Ethiopian restaurant on Grønland?',
      },
      { fromFemale: true, content: 'Yes so many times! Their tibs is the best in Oslo.' },
      { fromFemale: false, content: 'We could go together sometime if you are up for it?' },
      { fromFemale: true, content: 'I would really like that 😊' },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[6], // Sara
    maleEmail: DEMO_MALE_EMAILS[6], // Natnael
    messages: [
      { fromFemale: true, content: 'Hey Natnael! Business owner — what do you do?' },
      {
        fromFemale: false,
        content:
          'I run a small Ethiopian import/export business in Oslo. Mostly spices and coffee. You?',
      },
      { fromFemale: true, content: 'Fashion designer here! We should collab 😄' },
      {
        fromFemale: false,
        content:
          'A designer who loves habesha fashion, that is amazing. I would love to see your work.',
      },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[7], // Liya
    maleEmail: DEMO_MALE_EMAILS[7], // Biruk
    messages: [
      { fromFemale: false, content: 'Selam Liya! A designer in New York — what kind of design?' },
      { fromFemale: true, content: 'UX/UI design for fintech apps. What is Toronto life like?' },
      {
        fromFemale: false,
        content:
          'Amazing honestly. Big habesha community, four seasons, great food. You should visit.',
      },
      { fromFemale: true, content: 'I have been thinking about it! Maybe for Timkat.' },
      {
        fromFemale: false,
        content: 'That would be perfect timing. The community celebration here is incredible.',
      },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[8], // Bethlehem
    maleEmail: DEMO_MALE_EMAILS[8], // Solomon
    messages: [
      { fromFemale: false, content: 'Selam Bethlehem! DC to DC match, I love it.' },
      {
        fromFemale: true,
        content: '😄 Ha! Yes finally someone nearby. Are you in the city or suburbs?',
      },
      { fromFemale: false, content: 'Right in DC, near U Street. You?' },
      {
        fromFemale: true,
        content:
          'Silver Spring! Close enough. Do you know the Ethiopian restaurants on 9th Street?',
      },
      { fromFemale: false, content: 'I go there almost every weekend. Best injera in DC.' },
      { fromFemale: true, content: 'We should go together! Saturday evening?' },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[9], // Mahlet
    maleEmail: DEMO_MALE_EMAILS[9], // Mikias
    messages: [
      { fromFemale: false, content: 'Hey Mahlet! Minneapolis has a huge Habesha community right?' },
      {
        fromFemale: true,
        content: 'Definitely one of the largest outside East Africa! You are in Melbourne?',
      },
      {
        fromFemale: false,
        content: 'Yes, moved here five years ago. Smaller community but very tight-knit.',
      },
      {
        fromFemale: true,
        content: 'That sounds nice actually. What do you miss most about Ethiopia?',
      },
      {
        fromFemale: false,
        content: 'The coffee, the food, and the warmth of people honestly. No substitute.',
      },
      {
        fromFemale: true,
        content: 'The warmth is so real. I try to recreate that here in the community.',
      },
    ],
  },
  {
    femaleEmail: DEMO_FEMALE_EMAILS[9], // Mahlet
    maleEmail: DEMO_MALE_EMAILS[2], // Samuel
    messages: [
      { fromFemale: false, content: 'Selam Mahlet! Young and already so accomplished, respect.' },
      { fromFemale: true, content: '😄 Thank you Samuel! Still a student but working hard.' },
      { fromFemale: false, content: 'What are you studying?' },
      { fromFemale: true, content: 'Computer Science. Want to work in tech like my older sister.' },
    ],
  },
];

export const matchesSeeder: SeedTask = {
  name: 'demo-matches',
  run: async ({ prisma }) => {
    const existing = await prisma.match.count({
      where: {
        users: {
          some: { user: { email: { endsWith: DEMO_EMAIL_DOMAIN } } },
        },
      },
    });
    if (existing > 0) return;

    faker.seed(42);

    const allEmails = [...DEMO_FEMALE_EMAILS, ...DEMO_MALE_EMAILS];
    const users = await prisma.user.findMany({
      where: { email: { in: allEmails } },
      select: { id: true, email: true },
    });
    const emailToId = new Map(users.map((u) => [u.email, u.id]));

    for (const def of MATCH_DEFINITIONS) {
      const femaleId = emailToId.get(def.femaleEmail);
      const maleId = emailToId.get(def.maleEmail);
      if (!femaleId || !maleId) continue;

      const messageCount = def.messages.length;
      const matchedAt = faker.date.recent({ days: 30 });
      const lastMessageAt = faker.date.between({ from: matchedAt, to: new Date() });

      const match = await prisma.match.create({
        data: {
          matchedAt,
          lastMessageAt,
          users: {
            create: [
              { userId: femaleId, unreadCount: faker.number.int({ min: 0, max: 3 }) },
              { userId: maleId, unreadCount: faker.number.int({ min: 0, max: 3 }) },
            ],
          },
        },
      });

      let msgTime = new Date(matchedAt.getTime() + 60_000);
      for (const msg of def.messages) {
        const senderId = msg.fromFemale ? femaleId : maleId;
        msgTime = new Date(msgTime.getTime() + faker.number.int({ min: 60_000, max: 900_000 }));
        await prisma.message.create({
          data: {
            matchId: match.id,
            senderId,
            content: msg.content,
            type: msg.type ?? MessageType.TEXT,
            isRead: msgTime < lastMessageAt,
            readAt:
              msgTime < lastMessageAt
                ? faker.date.between({ from: msgTime, to: lastMessageAt })
                : null,
            createdAt: msgTime,
          },
        });
      }

      // Notification: match event for both users
      await prisma.notification.createMany({
        data: [
          {
            userId: femaleId,
            type: 'MATCH',
            title: 'New Match!',
            body: 'You have a new match. Say hello!',
            isRead: faker.datatype.boolean(),
            isSent: true,
            createdAt: matchedAt,
          },
          {
            userId: maleId,
            type: 'MATCH',
            title: 'New Match!',
            body: 'You have a new match. Say hello!',
            isRead: faker.datatype.boolean(),
            isSent: true,
            createdAt: matchedAt,
          },
        ],
      });

      // Notification: message events for last messageCount messages
      const lastMessages = def.messages.slice(-Math.min(messageCount, 2));
      for (const msg of lastMessages) {
        const recipientId = msg.fromFemale ? maleId : femaleId;
        await prisma.notification.create({
          data: {
            userId: recipientId,
            type: 'MESSAGE',
            title: 'New Message',
            body: msg.content.slice(0, 80),
            isRead: faker.datatype.boolean(),
            isSent: true,
            createdAt: lastMessageAt,
          },
        });
      }
    }
  },
};
