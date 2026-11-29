import type { ChapterEvent } from "@/lib/platform/types";
import { CHAPTER_TIME_ZONE, chapterDayKey, chapterParts } from "@/lib/time-zone";

const dateFmt: Intl.DateTimeFormatOptions = {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: CHAPTER_TIME_ZONE,
};

const timeFmt: Intl.DateTimeFormatOptions = {
  hour: "numeric",
  minute: "2-digit",
  timeZone: CHAPTER_TIME_ZONE,
};

const monthFmt: Intl.DateTimeFormatOptions = {
  month: "short",
  timeZone: CHAPTER_TIME_ZONE,
};

export function eventMonthDay(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const month = date.toLocaleDateString("en-US", monthFmt).toUpperCase();
  const day = String(chapterParts(date).day).padStart(2, "0");
  return `${month} ${day}`;
}

export function eventTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-US", timeFmt);
}

export function eventWhen(event: ChapterEvent) {
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) return "";

  const datePart = start.toLocaleDateString("en-US", dateFmt);
  const startTime = start.toLocaleTimeString("en-US", timeFmt);

  if (!event.ends_at) {
    return `${datePart} · ${startTime}`;
  }

  const end = new Date(event.ends_at);
  if (Number.isNaN(end.getTime())) {
    return `${datePart} · ${startTime}`;
  }

  const sameDay = chapterDayKey(start) === chapterDayKey(end);
  const endTime = end.toLocaleTimeString("en-US", timeFmt);
  if (sameDay) {
    return `${datePart} · ${startTime}–${endTime}`;
  }

  const endDate = end.toLocaleDateString("en-US", dateFmt);
  return `${datePart} ${startTime} – ${endDate} ${endTime}`;
}

export function isUpcomingEvent(event: ChapterEvent, now = Date.now()) {
  return new Date(event.starts_at).getTime() >= now - 2 * 60 * 60 * 1000;
}

export function eventDateRangeLabel(event: ChapterEvent) {
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) return "";
  const month = start.toLocaleDateString("en-US", monthFmt);
  const startParts = chapterParts(start);
  const startDay = startParts.day;
  if (!event.ends_at) return `${month} ${startDay}`;

  const end = new Date(event.ends_at);
  if (Number.isNaN(end.getTime()) || chapterDayKey(start) === chapterDayKey(end)) {
    return `${month} ${startDay}`;
  }
  const endParts = chapterParts(end);
  if (startParts.month === endParts.month && startParts.year === endParts.year) {
    return `${month} ${startDay}–${endParts.day}`;
  }
  return `${month} ${startDay} – ${end.toLocaleDateString("en-US", monthFmt)} ${endParts.day}`;
}

export function eventWeekdayRangeLabel(event: ChapterEvent) {
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) return "";
  const weekday = (date: Date, style: "long" | "short") =>
    date
      .toLocaleDateString("en-US", { weekday: style, timeZone: CHAPTER_TIME_ZONE })
      .toUpperCase();
  if (!event.ends_at) {
    return weekday(start, "long");
  }
  const end = new Date(event.ends_at);
  if (Number.isNaN(end.getTime()) || chapterDayKey(start) === chapterDayKey(end)) {
    return weekday(start, "long");
  }
  return `${weekday(start, "short")}–${weekday(end, "short")}`;
}

export function eventBadge(event: ChapterEvent) {
  const title = event.title.toLowerCase();
  if (
    title.includes("conference") ||
    title.includes("cdc") ||
    title.includes("icdc")
  ) {
    return "CONFERENCE";
  }
  return "CHAPTER";
}
