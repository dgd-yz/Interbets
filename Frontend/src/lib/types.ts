export type TournamentStatus = "DRAFT" | "ACTIVE" | "FINISHED";
export type StageType = "GROUP" | "KNOCKOUT";
export type PlayerPosition = "GOALKEEPER" | "FIELD";
export type GameStatus = "SCHEDULED" | "LIVE" | "FINISHED";

export type Tournament = {
  id: number;
  name: string;
  sport: string;
  status: TournamentStatus;
  startDate: string | null;
  endDate: string | null;
  logoUrl: string | null;
  predictionsCloseAt: string | null;
  awards: {
    championTeamId: number | null;
    runnerUpTeamId: number | null;
    bestPlayerId: number | null;
    bestGoalkeeperId: number | null;
    topScorerId: number | null;
  };
};
export type ScoringRules = {
  pointsOutcome: number;
  pointsExactScore: number;
  pointsChampion: number;
  pointsRunnerUp: number;
  pointsBestPlayer: number;
  pointsBestGoalkeeper: number;
  pointsTopScorer: number;
};
export type Stage = { id: number; name: string; type: StageType; position: number };
export type Group = { id: number; stageId: number; name: string };
export type Team = { id: number; name: string; schoolClass: string | null; logoUrl: string | null; color: string | null };

export type MySummary = {
  position: number | null;
  totalPlayers: number;
  points: number;
  exactHits: number;
  outcomeHits: number;
  misses: number;
  predictions: number;
};

export type AdminOverview = {
  activeTournaments: number;
  draftTournaments: number;
  gamesToday: number;
  students: number;
  pendingReports: number;
  pendingResults: { game: Game; tournament: Tournament }[];
};

export const TEAM_COLORS = ["#0f9d58", "#1e88e5", "#f59e0b", "#8e24aa", "#e53935", "#00897b", "#f4511e", "#3949ab", "#6d4c41", "#d81b60", "#546e7a", "#111827"];
export type TournamentTeam = { team: Team; groupId: number | null };
export type Player = {
  id: number;
  teamId: number;
  name: string;
  position: PlayerPosition;
  shirtNumber: number | null;
  photoUrl: string | null;
};
export type Game = {
  id: number;
  tournamentId: number;
  stageId: number;
  groupId: number | null;
  home: Team;
  away: Team;
  kickoffAt: string;
  venue: string | null;
  status: GameStatus;
  homeScore: number | null;
  awayScore: number | null;
};
export type TournamentDetail = {
  tournament: Tournament;
  stages: Stage[];
  groups: Group[];
  teams: TournamentTeam[];
  games: Game[];
};

export type GameView = { game: Game; tournament: Tournament };

export type CommentStatus = "VISIBLE" | "HIDDEN" | "DELETED";
export type ReportReason = "OFFENSIVE" | "BULLYING" | "SPAM" | "OTHER";
export type CommentItem = {
  id: number;
  parentId: number | null;
  userId: number;
  userName: string;
  avatarUrl: string | null;
  schoolClass: string | null;
  body: string | null;
  status: CommentStatus;
  createdAt: string;
  mine: boolean;
  reported: boolean;
};
export type ReportItem = {
  commentId: number;
  body: string;
  commentStatus: CommentStatus;
  authorId: number;
  authorName: string;
  authorUsername: string;
  gameId: number;
  gameLabel: string;
  reports: number;
  reasons: ReportReason[];
  latestAt: string;
};
export type AdminUser = {
  id: number;
  name: string;
  username: string;
  schoolClass: string | null;
  role: "USER" | "ADMIN";
  banned: boolean;
  mutedUntil: string | null;
  createdAt: string;
};

export const reasonLabel: Record<ReportReason, string> = {
  OFFENSIVE: "Ofensivo",
  BULLYING: "Bullying",
  SPAM: "Spam",
  OTHER: "Outro",
};

export function formatShort(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export type Outcome = "HOME" | "DRAW" | "AWAY";
export type Prediction = {
  gameId: number;
  outcome: Outcome;
  homeScore: number | null;
  awayScore: number | null;
  points: number | null;
};
export type PredictionItem = { prediction: Prediction; game: Game };
export type Extra = {
  championTeamId: number | null;
  runnerUpTeamId: number | null;
  bestPlayerId: number | null;
  bestGoalkeeperId: number | null;
  topScorerId: number | null;
  points: number | null;
};
export type ExtraResponse = { open: boolean; closesAt: string | null; prediction: Extra | null };

export function outcomeOf(home: number, away: number): Outcome {
  return home > away ? "HOME" : home < away ? "AWAY" : "DRAW";
}

export function pickLabel(game: Game, outcome: Outcome) {
  return outcome === "HOME" ? game.home.name : outcome === "AWAY" ? game.away.name : "Empate";
}

export const statusLabel: Record<TournamentStatus, string> = {
  DRAFT: "Rascunho",
  ACTIVE: "Em andamento",
  FINISHED: "Encerrado",
};

export function formatKickoff(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

/** ISO (UTC) → valor para <input type="datetime-local"> no fuso local. */
export function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
