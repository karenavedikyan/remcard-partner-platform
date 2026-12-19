import type { Metadata } from "next";
import { siteOpenGraphImageUrl, SITE_OG_IMAGE_ALT } from "@/lib/site-opengraph";

export const LINK_PREVIEW_FALLBACK_TITLE = "Ссылка больше не работает";
export const LINK_PREVIEW_FALLBACK_DESCRIPTION =
  "Попросите отправителя прислать новую ссылку.";

export const LINK_PREVIEW_DEFAULT_SENDER_NAME = "Партнёр RemCard";

export type LinkPreviewOgIcon =
  | "tasks"
  | "offer"
  | "progress"
  | "box"
  | "transfer"
  | "partners"
  | "talk"
  | "staff";

export type LinkPreviewTopicKey =
  | "worker"
  | "offer"
  | "progress"
  | "materials"
  | "transfer"
  | "invite"
  | "discussion"
  | "staff";

export type LinkPreviewTopic = {
  openGraphPath: string;
  siteName: "RemCard PROF" | "RemCard";
  showPartnersSubtitle: boolean;
  title: (senderName: string) => string;
  description: string;
  slogan: [string, string];
  label: string;
  icon: LinkPreviewOgIcon;
};

export const linkPreviewTopics: Record<LinkPreviewTopicKey, LinkPreviewTopic> = {
  worker: {
    openGraphPath: "/w/opengraph-image",
    siteName: "RemCard PROF",
    showPartnersSubtitle: true,
    title: (name) => `${name} поручает вам задачи по ремонту`,
    description:
      "Список ваших работ по объекту. Отмечайте сделанное и пишите ведущему. Регистрация не нужна.",
    slogan: ["Ваши задачи", "по объекту"],
    label: "Поручение по проекту",
    icon: "tasks",
  },
  offer: {
    openGraphPath: "/kp/opengraph-image",
    siteName: "RemCard",
    showPartnersSubtitle: false,
    title: (name) => `${name} отправляет вам коммерческое предложение`,
    description:
      "Работы, сроки и стоимость по вашему ремонту. Откройте и ответьте исполнителю.",
    slogan: ["Предложение", "по вашему ремонту"],
    label: "Коммерческое предложение",
    icon: "offer",
  },
  progress: {
    openGraphPath: "/p/opengraph-image",
    siteName: "RemCard",
    showPartnersSubtitle: false,
    title: (name) => `${name} показывает ход вашего ремонта`,
    description: "Этапы, сроки и что уже сделано на вашем объекте.",
    slogan: ["Ваш ремонт", "на одной странице"],
    label: "Ход ремонта",
    icon: "progress",
  },
  materials: {
    openGraphPath: "/m/opengraph-image",
    siteName: "RemCard PROF",
    showPartnersSubtitle: true,
    title: (name) => `${name} запрашивает цены на материалы`,
    description: "Список позиций и срок. Откройте и укажите цену и наличие.",
    slogan: ["Заявка", "на материалы"],
    label: "Запрос цен и наличия",
    icon: "box",
  },
  transfer: {
    openGraphPath: "/projects/transfer-preview/opengraph-image",
    siteName: "RemCard PROF",
    showPartnersSubtitle: true,
    title: (name) => `${name} передаёт вам проект`,
    description: "Откройте в кабинете, чтобы принять проект со всеми этапами.",
    slogan: ["Проект", "переходит к вам"],
    label: "Передача проекта",
    icon: "transfer",
  },
  invite: {
    openGraphPath: "/invite/opengraph-image",
    siteName: "RemCard PROF",
    showPartnersSubtitle: true,
    title: (name) => `${name} приглашает вас к сотрудничеству`,
    description: "",
    slogan: ["Ваши рекомендации.", "Понятные условия."],
    label: "Приглашение к сотрудничеству",
    icon: "partners",
  },
  discussion: {
    openGraphPath: "/invite/discussion/opengraph-image",
    siteName: "RemCard PROF",
    showPartnersSubtitle: true,
    title: (name) => `${name} приглашает обсудить сотрудничество`,
    description: "",
    slogan: ["Обсудим", "условия работы"],
    label: "Обсуждение условий",
    icon: "talk",
  },
  staff: {
    openGraphPath: "/invite/accept/opengraph-image",
    siteName: "RemCard PROF",
    showPartnersSubtitle: true,
    title: (name) => `${name} приглашает вас в команду`,
    description: "Примите приглашение и работайте в одном кабинете.",
    slogan: ["Добро пожаловать", "в команду"],
    label: "Приглашение сотрудника",
    icon: "staff",
  },
};

export const linkPreviewTopicOgVisual = Object.fromEntries(
  Object.entries(linkPreviewTopics).map(([key, topic]) => [
    key,
    {
      showPartnersSubtitle: topic.showPartnersSubtitle,
      slogan: topic.slogan,
      label: topic.label,
      icon: topic.icon,
      footerSiteName: topic.siteName,
    },
  ]),
) as Record<
  LinkPreviewTopicKey,
  {
    showPartnersSubtitle: boolean;
    slogan: [string, string];
    label: string;
    icon: LinkPreviewOgIcon;
    footerSiteName: "RemCard PROF" | "RemCard";
  }
>;

export function formatLinkPreviewSenderName(name?: string | null): string {
  const trimmed = name?.trim();
  return trimmed || LINK_PREVIEW_DEFAULT_SENDER_NAME;
}

export function linkPreviewOgImageUrl(appOrigin: string, topicKey: LinkPreviewTopicKey): string {
  const base = appOrigin.replace(/\/+$/, "");
  return `${base}${linkPreviewTopics[topicKey].openGraphPath}`;
}

export type BuildLinkPreviewMetadataInput = {
  topicKey: LinkPreviewTopicKey;
  pageUrl: string;
  appOrigin: string;
  senderName?: string | null;
  description?: string;
  valid: boolean;
  ogImageAlt?: string;
};

function buildOpenGraph(input: {
  title: string;
  description: string;
  pageUrl: string;
  ogImageUrl: string;
  siteName: string;
  imageAlt: string;
}): NonNullable<Metadata["openGraph"]> {
  return {
    title: input.title,
    description: input.description,
    url: input.pageUrl,
    siteName: input.siteName,
    locale: "ru_RU",
    type: "website",
    images: [
      {
        url: input.ogImageUrl,
        width: 1200,
        height: 630,
        alt: input.imageAlt,
      },
    ],
  };
}

function buildTwitter(input: {
  title: string;
  description: string;
  ogImageUrl: string;
}): NonNullable<Metadata["twitter"]> {
  return {
    card: "summary_large_image",
    title: input.title,
    description: input.description,
    images: [input.ogImageUrl],
  };
}

/** Shared Open Graph / Twitter metadata for themed partner links. */
export function buildLinkPreviewMetadata(input: BuildLinkPreviewMetadataInput): Metadata {
  const topic = linkPreviewTopics[input.topicKey];
  const origin = input.appOrigin.replace(/\/+$/, "");
  const base: Metadata = {
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    metadataBase: new URL(origin),
  };

  const themedImageUrl = linkPreviewOgImageUrl(origin, input.topicKey);
  const fallbackImageUrl = siteOpenGraphImageUrl(origin);

  if (!input.valid) {
    const title = LINK_PREVIEW_FALLBACK_TITLE;
    const description = LINK_PREVIEW_FALLBACK_DESCRIPTION;
    const ogImageUrl = fallbackImageUrl;
    return {
      ...base,
      title: `${title} · RemCard PROF`,
      description,
      openGraph: buildOpenGraph({
        title,
        description,
        pageUrl: input.pageUrl,
        ogImageUrl,
        siteName: topic.siteName,
        imageAlt: SITE_OG_IMAGE_ALT,
      }),
      twitter: buildTwitter({ title, description, ogImageUrl }),
    };
  }

  const name = formatLinkPreviewSenderName(input.senderName);
  const title = topic.title(name);
  const description = input.description ?? topic.description;
  const ogImageUrl = themedImageUrl;
  const imageAlt =
    input.ogImageAlt ?? `${topic.slogan.join(" ")}. ${topic.label}`;

  return {
    ...base,
    title: `${title} · ${topic.siteName}`,
    description,
    openGraph: buildOpenGraph({
      title,
      description,
      pageUrl: input.pageUrl,
      ogImageUrl,
      siteName: topic.siteName,
      imageAlt,
    }),
    twitter: buildTwitter({ title, description, ogImageUrl }),
  };
}