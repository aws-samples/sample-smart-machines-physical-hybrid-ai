/**
 * Translates agent step messages from English to the current locale.
 * Uses pattern matching since messages come from the backend with dynamic values.
 */

const EXACT: Record<string, Record<string, string>> = {
  ja: {
    "Building scenario...": "シナリオ構築中...",
    "Clearing all scenario overrides": "全シナリオオーバーライドをクリア中",
    "Reading active overrides": "アクティブなオーバーライドを読み込み中",
    "📋 Reading alert thresholds": "📋 アラート閾値を読み込み中",
    "🔄 Resetting alert thresholds to defaults": "🔄 アラート閾値をデフォルトにリセット中",
    "🧠 Orchestrator → Analyzing request": "🧠 オーケストレーター → リクエスト分析中",
    "🔍 Knowledge Agent → Searching equipment documentation": "🔍 ナレッジエージェント → 機器ドキュメント検索中",
    "📊 Fleet Agent → Scanning active machines": "📊 フリートエージェント → 稼働中マシンをスキャン中",
  },
  nl: {
    "Building scenario...": "Scenario opbouwen...",
    "Clearing all scenario overrides": "Alle scenario-overschrijvingen wissen",
    "Reading active overrides": "Actieve overschrijvingen lezen",
    "📋 Reading alert thresholds": "📋 Alarmdrempels lezen",
    "🔄 Resetting alert thresholds to defaults": "🔄 Alarmdrempels herstellen naar standaard",
    "🧠 Orchestrator → Analyzing request": "🧠 Orchestrator → Verzoek analyseren",
    "🔍 Knowledge Agent → Searching equipment documentation": "🔍 Kennisagent → Apparatuurdocumentatie doorzoeken",
    "📊 Fleet Agent → Scanning active machines": "📊 Vlootagent → Actieve machines scannen",
  },
  it: {
    "Building scenario...": "Costruzione scenario...",
    "Clearing all scenario overrides": "Cancellazione sovrascritture scenario",
    "Reading active overrides": "Lettura sovrascritture attive",
    "📋 Reading alert thresholds": "📋 Lettura soglie di allarme",
    "🔄 Resetting alert thresholds to defaults": "🔄 Ripristino soglie ai valori predefiniti",
    "🧠 Orchestrator → Analyzing request": "🧠 Orchestratore → Analisi richiesta",
    "🔍 Knowledge Agent → Searching equipment documentation": "🔍 Agente conoscenza → Ricerca documentazione",
    "📊 Fleet Agent → Scanning active machines": "📊 Agente flotta → Scansione macchine attive",
  },
  es: {
    "Building scenario...": "Construyendo escenario...",
    "Clearing all scenario overrides": "Limpiando anulaciones de escenario",
    "Reading active overrides": "Leyendo anulaciones activas",
    "📋 Reading alert thresholds": "📋 Leyendo umbrales de alerta",
    "🔄 Resetting alert thresholds to defaults": "🔄 Restableciendo umbrales",
    "🧠 Orchestrator → Analyzing request": "🧠 Orquestador → Analizando solicitud",
    "🔍 Knowledge Agent → Searching equipment documentation": "🔍 Agente de conocimiento → Buscando documentación",
    "📊 Fleet Agent → Scanning active machines": "📊 Agente de flota → Escaneando máquinas activas",
  },
  fr: {
    "Building scenario...": "Construction du scénario...",
    "Clearing all scenario overrides": "Suppression des substitutions",
    "Reading active overrides": "Lecture des substitutions actives",
    "📋 Reading alert thresholds": "📋 Lecture des seuils d'alerte",
    "🔄 Resetting alert thresholds to defaults": "🔄 Réinitialisation des seuils",
    "🧠 Orchestrator → Analyzing request": "🧠 Orchestrateur → Analyse de la demande",
    "🔍 Knowledge Agent → Searching equipment documentation": "🔍 Agent de connaissances → Recherche de documentation",
    "📊 Fleet Agent → Scanning active machines": "📊 Agent de flotte → Scan des machines actives",
  },
  de: {
    "Building scenario...": "Szenario wird erstellt...",
    "Clearing all scenario overrides": "Alle Überschreibungen werden gelöscht",
    "Reading active overrides": "Aktive Überschreibungen werden gelesen",
    "📋 Reading alert thresholds": "📋 Alarmschwellen werden gelesen",
    "🔄 Resetting alert thresholds to defaults": "🔄 Alarmschwellen zurücksetzen",
    "🧠 Orchestrator → Analyzing request": "🧠 Orchestrator → Anfrage wird analysiert",
    "🔍 Knowledge Agent → Searching equipment documentation": "🔍 Wissensagent → Dokumentation wird durchsucht",
    "📊 Fleet Agent → Scanning active machines": "📊 Flottenagent → Aktive Maschinen werden gescannt",
  },
  ko: {
    "Building scenario...": "시나리오 구축 중...",
    "Clearing all scenario overrides": "모든 시나리오 오버라이드 삭제 중",
    "Reading active overrides": "활성 오버라이드 읽는 중",
    "📋 Reading alert thresholds": "📋 알림 임계값 읽는 중",
    "🔄 Resetting alert thresholds to defaults": "🔄 알림 임계값 재설정 중",
    "🧠 Orchestrator → Analyzing request": "🧠 오케스트레이터 → 요청 분석 중",
    "🔍 Knowledge Agent → Searching equipment documentation": "🔍 지식 에이전트 → 장비 문서 검색 중",
    "📊 Fleet Agent → Scanning active machines": "📊 플릿 에이전트 → 활성 머신 스캔 중",
  },
};

const PATTERNS: Record<string, { pattern: RegExp; template: string }[]> = {
  ja: [
    { pattern: /Applying override: (.+) on (\d+) machine\(s\)/, template: "オーバーライド適用中: $1 ($2台)" },
    { pattern: /Writing (\d+) user overrides to DynamoDB/, template: "$1件のユーザーオーバーライドをDBに書き込み中" },
    { pattern: /Writing overrides to S3 \((\d+) active\)/, template: "オーバーライド書き込み中 ($1件アクティブ)" },
    { pattern: /Cleared (\d+) user overrides from DynamoDB/, template: "DBから$1件のオーバーライドを削除" },
    { pattern: /Removing override (.+)/, template: "オーバーライド削除中: $1" },
    { pattern: /📡 Diagnostic Agent → Reading telemetry from (.+)/, template: "📡 診断エージェント → $1のテレメトリ読み取り中" },
    { pattern: /🔧 Diagnostic Agent → Running full diagnosis on (.+)/, template: "🔧 診断エージェント → $1の完全診断実行中" },
    { pattern: /🚨 Creating (.+) alert for (.+)/, template: "🚨 $2に$1アラートを作成中" },
    { pattern: /⚙️ Updating threshold for (.+)/, template: "⚙️ $1の閾値更新中" },
  ],
  nl: [
    { pattern: /Applying override: (.+) on (\d+) machine\(s\)/, template: "Overschrijving toepassen: $1 op $2 machine(s)" },
    { pattern: /Writing (\d+) user overrides to DynamoDB/, template: "$1 overschrijvingen schrijven naar DB" },
    { pattern: /Writing overrides to S3 \((\d+) active\)/, template: "Overschrijvingen schrijven ($1 actief)" },
    { pattern: /Cleared (\d+) user overrides from DynamoDB/, template: "$1 overschrijvingen verwijderd" },
    { pattern: /📡 Diagnostic Agent → Reading telemetry from (.+)/, template: "📡 Diagnoseagent → Telemetrie lezen van $1" },
    { pattern: /🔧 Diagnostic Agent → Running full diagnosis on (.+)/, template: "🔧 Diagnoseagent → Volledige diagnose op $1" },
    { pattern: /🚨 Creating (.+) alert for (.+)/, template: "🚨 $1 alarm voor $2" },
    { pattern: /⚙️ Updating threshold for (.+)/, template: "⚙️ Drempel bijwerken voor $1" },
  ],
  it: [
    { pattern: /Applying override: (.+) on (\d+) machine\(s\)/, template: "Applicazione sovrascrittura: $1 su $2 macchina/e" },
    { pattern: /Writing (\d+) user overrides to DynamoDB/, template: "Scrittura $1 sovrascritture su DB" },
    { pattern: /Writing overrides to S3 \((\d+) active\)/, template: "Scrittura sovrascritture ($1 attive)" },
    { pattern: /📡 Diagnostic Agent → Reading telemetry from (.+)/, template: "📡 Agente diagnostico → Lettura telemetria da $1" },
    { pattern: /🔧 Diagnostic Agent → Running full diagnosis on (.+)/, template: "🔧 Agente diagnostico → Diagnosi completa su $1" },
    { pattern: /🚨 Creating (.+) alert for (.+)/, template: "🚨 Creazione allarme $1 per $2" },
    { pattern: /⚙️ Updating threshold for (.+)/, template: "⚙️ Aggiornamento soglia per $1" },
  ],
  es: [
    { pattern: /Applying override: (.+) on (\d+) machine\(s\)/, template: "Aplicando: $1 en $2 máquina(s)" },
    { pattern: /Writing (\d+) user overrides to DynamoDB/, template: "Escribiendo $1 anulaciones en DB" },
    { pattern: /📡 Diagnostic Agent → Reading telemetry from (.+)/, template: "📡 Agente diagnóstico → Leyendo telemetría de $1" },
    { pattern: /🔧 Diagnostic Agent → Running full diagnosis on (.+)/, template: "🔧 Agente diagnóstico → Diagnóstico completo en $1" },
  ],
  fr: [
    { pattern: /Applying override: (.+) on (\d+) machine\(s\)/, template: "Application: $1 sur $2 machine(s)" },
    { pattern: /Writing (\d+) user overrides to DynamoDB/, template: "Écriture de $1 substitutions dans DB" },
    { pattern: /📡 Diagnostic Agent → Reading telemetry from (.+)/, template: "📡 Agent diagnostic → Lecture télémétrie de $1" },
    { pattern: /🔧 Diagnostic Agent → Running full diagnosis on (.+)/, template: "🔧 Agent diagnostic → Diagnostic complet sur $1" },
  ],
  de: [
    { pattern: /Applying override: (.+) on (\d+) machine\(s\)/, template: "Überschreibung: $1 auf $2 Maschine(n)" },
    { pattern: /Writing (\d+) user overrides to DynamoDB/, template: "$1 Überschreibungen in DB schreiben" },
    { pattern: /📡 Diagnostic Agent → Reading telemetry from (.+)/, template: "📡 Diagnoseagent → Telemetrie von $1 lesen" },
    { pattern: /🔧 Diagnostic Agent → Running full diagnosis on (.+)/, template: "🔧 Diagnoseagent → Volldiagnose auf $1" },
  ],
  ko: [
    { pattern: /Applying override: (.+) on (\d+) machine\(s\)/, template: "오버라이드 적용 중: $1 ($2대)" },
    { pattern: /Writing (\d+) user overrides to DynamoDB/, template: "$1개 오버라이드를 DB에 기록 중" },
    { pattern: /📡 Diagnostic Agent → Reading telemetry from (.+)/, template: "📡 진단 에이전트 → $1 텔레메트리 읽는 중" },
    { pattern: /🔧 Diagnostic Agent → Running full diagnosis on (.+)/, template: "🔧 진단 에이전트 → $1 전체 진단 중" },
  ],
};

export function translateStep(message: string, locale: string): string {
  if (locale === "en" || !message) return message;

  const exact = EXACT[locale]?.[message];
  if (exact) return exact;

  const patterns = PATTERNS[locale];
  if (patterns) {
    for (const { pattern, template } of patterns) {
      const match = message.match(pattern);
      if (match) {
        let result = template;
        for (let i = 1; i < match.length; i++) {
          result = result.replace(`$${i}`, match[i]);
        }
        return result;
      }
    }
  }

  return message;
}
