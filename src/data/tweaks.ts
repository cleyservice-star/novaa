import type { Risk, Section, Tweak } from "../types";

type Row = [string, string, string, string, Risk, Section, boolean];

const rows: Row[] = [
  // id, title, description, category, risk, section, needs admin
  ["file-ext", "Show file extensions", "Always show .exe, .txt and other extensions in File Explorer so fake files are easier to spot.", "Interface", "Safe", "general", false],
  ["transparency", "Disable transparency effects", "Removes the blurred glass look from Windows panels. Saves a little GPU time.", "Interface", "Safe", "general", false],
  ["animations", "Disable window animations", "Windows minimize and restore instantly instead of animating.", "Interface", "Safe", "general", false],
  ["visual-fx", "Visual effects: best performance", "Sets Windows visual effects to the performance preset. Sign out and in to see all of it.", "Performance", "Safe", "general", false],
  ["bg-apps", "Block background apps", "Stops Store apps from running in the background when you are not using them.", "Performance", "Safe", "general", false],
  ["startup-delay", "Remove startup delay", "Desktop apps start right after login instead of waiting a few seconds.", "Performance", "Safe", "general", false],
  ["power-plan", "High performance power plan", "Keeps the CPU responsive instead of ramping down. Uses more power on laptops. Revert returns to your previous plan.", "Performance", "Safe", "general", true],
  ["power-throttle", "Disable power throttling", "Stops Windows from slowing down background processes to save power.", "Performance", "Medium", "general", true],
  ["ad-id", "Disable advertising ID", "Apps can no longer use a tracking ID to personalize ads.", "Privacy", "Safe", "general", false],
  ["web-search", "Disable web results in Start", "Start search only looks at your PC and does not send what you type to Bing.", "Privacy", "Safe", "general", false],
  ["activity-history", "Disable activity history", "Stops Windows from recording and uploading which apps and files you opened.", "Privacy", "Safe", "general", true],
  ["location", "Disable location access", "Turns off the Windows location service for all apps.", "Privacy", "Safe", "general", true],
  ["telemetry", "Reduce diagnostic data", "Sets diagnostic data to the lowest level your edition of Windows allows.", "Privacy", "Medium", "general", true],
  ["game-bar", "Disable Xbox Game Bar capture", "Turns off background game recording and the overlay hooks.", "Gaming", "Safe", "general", false],
  ["game-mode", "Enable Windows Game Mode", "Prioritizes the game in focus and holds back driver installs while you play.", "Gaming", "Safe", "general", false],
  ["mouse-accel", "Disable mouse acceleration", "Mouse movement matches your hand movement 1:1. Takes effect after sign out.", "Gaming", "Safe", "general", false],
  ["fso", "Disable fullscreen optimizations", "Forces true fullscreen. Can fix stutter in some older games.", "Gaming", "Medium", "general", false],
  ["hags", "Hardware-accelerated GPU scheduling", "Lets the GPU manage its own scheduling. Needs a recent GPU driver and a restart.", "Gaming", "Medium", "general", true],
  ["net-throttle", "Disable network throttling", "Removes the limit Windows puts on network traffic while media is playing.", "Network", "Medium", "general", true],
  ["delivery-opt", "Disable Delivery Optimization sharing", "Your PC stops sharing Windows update files with other PCs.", "Network", "Safe", "general", true],
  ["sysmain", "Disable SysMain (Superfetch)", "Stops background preloading. Helps older hard drives and low-RAM PCs, may slow app launch on SSDs.", "Services", "Advanced", "advanced", true],
  ["hibernation", "Disable hibernation", "Deletes hiberfil.sys and frees several GB. Also turns off Fast Startup.", "Power", "Medium", "advanced", true],
  ["mem-compress", "Disable memory compression", "Only useful with plenty of RAM. Can raise memory use. Needs a restart.", "Memory", "Advanced", "advanced", true],
  ["last-access", "Disable last-access timestamps", "Fewer small disk writes on every file read. Needs a restart to fully apply.", "Storage", "Medium", "advanced", true],
  ["update-restart", "Block automatic restarts after updates", "Windows will not restart by itself while you are signed in.", "Updates", "Medium", "advanced", true],
];

export const TWEAKS: Tweak[] = rows.map(([id, title, description, category, risk, section, admin]) => ({
  id, title, description, category, risk, section, admin,
}));
export const TWEAK_BY_ID = Object.fromEntries(TWEAKS.map((t) => [t.id, t])) as Record<string, Tweak>;
export const TOTAL_TWEAKS = TWEAKS.length;

export const DEBLOAT_APPS = [
  ["Microsoft.BingNews", "News", "Ad-supported news feed"],
  ["Microsoft.BingWeather", "Weather", "Weather app"],
  ["Microsoft.GetHelp", "Get Help", "Support chat shortcut"],
  ["Microsoft.Getstarted", "Tips", "Windows tips and tutorials"],
  ["Microsoft.MicrosoftSolitaireCollection", "Solitaire Collection", "Card games with ads"],
  ["Microsoft.MicrosoftOfficeHub", "Microsoft 365 hub", "Office promotion app"],
  ["Microsoft.People", "People", "Contacts app"],
  ["Microsoft.WindowsFeedbackHub", "Feedback Hub", "Sends feedback to Microsoft"],
  ["Microsoft.YourPhone", "Phone Link", "Connects your phone to Windows"],
  ["Microsoft.ZuneMusic", "Media Player (Groove)", "Old music player"],
  ["Microsoft.ZuneVideo", "Movies & TV", "Video store and player"],
  ["Clipchamp.Clipchamp", "Clipchamp", "Video editor"],
  ["MicrosoftTeams", "Teams (personal)", "Chat app pinned to the taskbar"],
  ["Microsoft.549981C3F5F10", "Cortana", "Legacy voice assistant"],
] as const;

export const DEFAULT_STARTUP = [
  ["discord", "Discord", "Discord Inc.", "High", true],
  ["steam", "Steam Client", "Valve", "High", true],
  ["onedrive", "Microsoft OneDrive", "Microsoft", "Medium", true],
  ["teams", "Microsoft Teams", "Microsoft", "High", true],
  ["spotify", "Spotify", "Spotify AB", "Medium", true],
  ["gpu-tray", "GPU control panel tray", "NVIDIA", "Low", true],
  ["rgb", "RGB lighting software", "Peripheral vendor", "Medium", true],
  ["updater", "Adobe Updater", "Adobe", "Low", true],
] as const;

export const DNS_SERVERS: Record<string, { label: string; servers: string }> = {
  system: { label: "Automatic (from router)", servers: "Assigned by your network" },
  cloudflare: { label: "Cloudflare", servers: "1.1.1.1 / 1.0.0.1" },
  google: { label: "Google", servers: "8.8.8.8 / 8.8.4.4" },
  custom: { label: "Custom", servers: "Your own servers" },
};
