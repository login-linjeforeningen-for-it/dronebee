type LogLevel = 'debug' | 'info' | 'warn' | 'error'

type JsonLogEntry = {
    time: string
    level: LogLevel
    service: string
    runtime: 'api'
    environment: string
    pid: number
    hostname: string
    msg: string
    component?: string
    event?: string
    origin?: {
        file?: string
        line?: number
        column?: number
        function?: string
    }
    err?: {
        name: string
        message: string
        stack?: string
        code?: string | number
        cause?: unknown
    }
    context?: Record<string, unknown>
    data?: unknown[]
}

const REDACTED_KEYS = [
    'authorization',
    'cookie',
    'password',
    'secret',
    'token',
    'client_secret',
    'access_token',
    'refresh_token',
    'api_key'
]

const SECRET_PATTERNS: [RegExp, string][] = [
    [/\b(Bearer|Basic|Bot)\s+[\w.~+/=-]{16,}/gi, '$1 [REDACTED]'],
    [/\/(webhooks|interactions)\/(\d+)\/[\w-]+/gi, '/$1/$2/[REDACTED]'],
    [/\b[\w-]{20,}\.[\w-]{6,}\.[\w-]{20,}/g, '[REDACTED]'],
    [/:\/\/[^\s/@]+@/g, '://[REDACTED]@'],
    [/([?&][\w-]*(?:token|key|secret|password)=)[^&\s"]+/gi, '$1[REDACTED]']
]

function redactText(text: string) {
    return SECRET_PATTERNS.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text)
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function redactValue(value: unknown): unknown {
    if (value instanceof Error) {
        return serializeError(value)
    }

    if (Array.isArray(value)) {
        return value.map(redactValue)
    }

    if (!isRecord(value)) {
        return value
    }

    return Object.fromEntries(
        Object.entries(value).map(([key, innerValue]) => {
            const shouldRedact = REDACTED_KEYS.some((redactedKey) => key.toLowerCase().includes(redactedKey))

            if (shouldRedact) {
                return [key, '[REDACTED]']
            }

            return [key, redactValue(innerValue)]
        })
    )
}

function serializeError(error: Error & { code?: string | number; cause?: unknown }) {
    return {
        name: error.name,
        message: error.message,
        stack: error.stack,
        code: error.code,
        cause: redactValue(error.cause)
    }
}

function normalizeArgs(args: unknown[]) {
    let msg = ''
    let err: JsonLogEntry['err']
    let context: Record<string, unknown> | undefined
    const data: unknown[] = []

    for (const arg of args) {
        if (typeof arg === 'string') {
            msg = msg ? `${msg} ${arg}` : arg
            continue
        }

        if (arg instanceof Error) {
            err = serializeError(arg as Error & { code?: string | number; cause?: unknown })
            if (!msg) {
                msg = arg.message
            }
            continue
        }

        if (isRecord(arg) && !context) {
            context = redactValue(arg) as Record<string, unknown>
            continue
        }

        data.push(redactValue(arg))
    }

    return {
        msg: msg || 'Log entry',
        err,
        context,
        data: data.length > 0 ? data : undefined
    }
}

function getOrigin() {
    const stack = new Error().stack?.split('\n').slice(2) ?? []
    const frame = stack.find(
        (line) =>
            !line.includes('jsonLogger.ts') && !line.includes('node:internal') && !line.includes('pino') && !line.includes('<anonymous>')
    )

    if (!frame) {
        return undefined
    }

    const match = frame.match(/at (?:(.+?) )?\(?(.+):(\d+):(\d+)\)?$/)

    if (!match) {
        return undefined
    }

    return {
        function: match[1],
        file: match[2],
        line: Number(match[3]),
        column: Number(match[4])
    }
}

function write(entry: JsonLogEntry) {
    process.stdout.write(`${JSON.stringify(entry, (_, value) => (typeof value === 'string' ? redactText(value) : value))}\n`)
}

export function log(level: LogLevel, msg: string, context?: Record<string, unknown>) {
    write({
        time: new Date().toISOString(),
        level,
        service: 'tekkom_bot_api',
        runtime: 'api',
        environment: process.env.NODE_ENV ?? 'development',
        pid: process.pid,
        hostname: process.env.HOSTNAME ?? 'unknown',
        msg,
        context: context ? (redactValue(context) as Record<string, unknown>) : undefined,
        origin: getOrigin()
    })
}

export function installJsonConsoleLogger() {
    const methods: Array<{ consoleMethod: 'log' | 'info' | 'warn' | 'error'; level: LogLevel }> = [
        { consoleMethod: 'log', level: 'info' },
        { consoleMethod: 'info', level: 'info' },
        { consoleMethod: 'warn', level: 'warn' },
        { consoleMethod: 'error', level: 'error' }
    ]

    for (const { consoleMethod, level } of methods) {
        console[consoleMethod] = (...args: unknown[]) => {
            const normalized = normalizeArgs(args)
            write({
                time: new Date().toISOString(),
                level,
                service: 'tekkom_bot_api',
                runtime: 'api',
                environment: process.env.NODE_ENV ?? 'development',
                pid: process.pid,
                hostname: process.env.HOSTNAME ?? 'unknown',
                msg: normalized.msg,
                err: normalized.err,
                context: normalized.context,
                data: normalized.data,
                origin: getOrigin()
            })
        }
    }
}
