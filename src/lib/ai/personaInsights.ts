import { formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";

export function buildInsightHighlights(data: WrappedReportData): string[] {
  const highlights: string[] = [];
  if (data.topLikedCreators[0]) {
    highlights.push(
      `Your #1 creator is ${data.topLikedCreators[0].label} with ${formatCount(
        data.topLikedCreators[0].count
      )} likes.`
    );
  }
  if (data.topConversations[0]) {
    highlights.push(
      `Your most active chat is ${data.topConversations[0].label} (${formatCount(
        data.topConversations[0].count
      )} messages).`
    );
  }
  if (data.topSearches[0]) {
    highlights.push(
      `Your top search was "${data.topSearches[0].label}" (${formatCount(
        data.topSearches[0].count
      )} times).`
    );
  }
  return highlights;
}

export function getPersonaReason(data: WrappedReportData): string {
  const { title } = data.persona;
  if (title.includes("DM Legend")) {
    return `You sent and received ${formatCount(data.messagesCount)} messages across ${formatCount(
      data.conversationsCount ?? data.topConversations.length
    )} chats.`;
  }
  if (title.includes("Aesthetic Curator")) {
    return `You saved ${formatCount(data.savedCount)} posts alongside ${formatCount(
      data.likesCount
    )} likes.`;
  }
  if (title.includes("Main Character")) {
    return `You wrote ${formatCount(data.commentsCount)} comments and interacted with ${formatCount(
      data.storyInteractionsCount
    )} stories.`;
  }
  if (title.includes("Story Reactor")) {
    return `You made ${formatCount(data.storyInteractionsCount)} story reactions, polls, and sliders.`;
  }
  if (title.includes("Creator Magnet")) {
    return `You have ${formatCount(data.followersCount)} followers while following ${formatCount(
      data.followingCount
    )} accounts.`;
  }
  return `You gave ${formatCount(data.likesCount)} likes and kept ${formatCount(
    data.mutualsCount
  )} mutual friends.`;
}
