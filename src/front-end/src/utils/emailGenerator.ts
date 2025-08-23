import { UserDetails, Prospect, GeneratedEmail } from '../types';

export const generateEmail = (userDetails: UserDetails, prospect: Prospect): GeneratedEmail => {
  // Generate subject line
  const subjectTemplates = [
    `Quick question about ${prospect.company || 'your business'}`,
    `${userDetails.company} + ${prospect.company || prospect.name} partnership opportunity`,
    `Helping ${prospect.company || prospect.name} with ${getRandomBenefit()}`,
    `${prospect.name}, interested in ${getRandomValue()}?`,
  ];
  
  const subject = subjectTemplates[Math.floor(Math.random() * subjectTemplates.length)];

  // Generate email content
  const greeting = `Hi ${prospect.name},`;
  
  const introduction = getIntroduction(userDetails, prospect);
  const value = getValueProposition(userDetails, prospect);
  const callToAction = userDetails.callToAction || getDefaultCTA();
  const signature = getSignature(userDetails);

  const content = `${greeting}

${introduction}

${value}

${callToAction}

${signature}`;

  return {
    prospectId: prospect.id,
    subject,
    content,
    prospect,
  };
};

const getRandomBenefit = (): string => {
  const benefits = [
    'growth strategies',
    'operational efficiency',
    'cost reduction',
    'digital transformation',
    'market expansion',
    'customer acquisition',
  ];
  return benefits[Math.floor(Math.random() * benefits.length)];
};

const getRandomValue = (): string => {
  const values = [
    'increasing revenue by 25%',
    'reducing operational costs',
    'streamlining your processes',
    'expanding your market reach',
    'improving customer satisfaction',
    'accelerating growth',
  ];
  return values[Math.floor(Math.random() * values.length)];
};

const getIntroduction = (userDetails: UserDetails, prospect: Prospect): string => {
  const intros = [
    `I'm ${userDetails.name}, ${userDetails.position} at ${userDetails.company}. I've been following ${prospect.company || 'your work'} and I'm impressed by what you're doing.`,
    `My name is ${userDetails.name} and I'm the ${userDetails.position} at ${userDetails.company}. I noticed ${prospect.company || 'your business'} and thought there might be a great opportunity for us to work together.`,
    `I hope this email finds you well. I'm ${userDetails.name} from ${userDetails.company}, and I've been researching companies like ${prospect.company || 'yours'} that are making a real impact in their industry.`,
  ];
  
  return intros[Math.floor(Math.random() * intros.length)];
};

const getValueProposition = (userDetails: UserDetails, prospect: Prospect): string => {
  const tone = userDetails.tone.toLowerCase();
  
  const propositions = {
    professional: `At ${userDetails.company}, we specialize in helping companies like ${prospect.company || 'yours'} achieve sustainable growth through innovative solutions. Our proven methodology has helped similar organizations increase their efficiency by up to 40%.`,
    friendly: `We've been working with companies similar to ${prospect.company || 'yours'} and have seen some amazing results! Our approach is collaborative and focused on building long-term partnerships that drive real value.`,
    casual: `So here's the thing - we've been helping businesses like ${prospect.company || 'yours'} solve some pretty common challenges, and I think we could do something great together.`,
    formal: `${userDetails.company} has established itself as a leader in providing strategic solutions to organizations seeking to optimize their operations and accelerate growth. We would be honored to explore how our expertise might benefit ${prospect.company || 'your organization'}.`,
    enthusiastic: `I'm really excited about the possibility of working with ${prospect.company || 'you'}! We've had incredible success helping similar companies transform their operations and achieve breakthrough results.`,
    direct: `I'll cut straight to the point: ${userDetails.company} can help ${prospect.company || 'your business'} increase revenue and reduce costs. We've done it for dozens of companies in your space.`,
  };
  
  return propositions[tone as keyof typeof propositions] || propositions.professional;
};

const getDefaultCTA = (): string => {
  const ctas = [
    "Would you be open to a brief 15-minute call this week to discuss how we might be able to help?",
    "I'd love to share some specific examples of how we've helped similar companies. Are you available for a quick call?",
    "Would you be interested in learning more? I'd be happy to send over some case studies or hop on a brief call.",
  ];
  
  return ctas[Math.floor(Math.random() * ctas.length)];
};

const getSignature = (userDetails: UserDetails): string => {
  return `Best regards,

${userDetails.name}
${userDetails.position}
${userDetails.company}
${userDetails.email}
${userDetails.phone}`;
};

export const generateAllEmails = (userDetails: UserDetails, prospects: Prospect[]): GeneratedEmail[] => {
  return prospects.map(prospect => generateEmail(userDetails, prospect));
};