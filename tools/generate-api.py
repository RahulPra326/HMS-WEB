#!/usr/bin/env python3
"""Generates typed models and HTTP clients for the Angular app from each service's OpenAPI document."""
import json, re, os, sys
SVCS = ["Identity","Patient","Doctor","Appointment","OPD","IPD","Pharmacy","Laboratory","Billing","Inventory","Notification","Reporting"]
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "src", "app", "api")
os.makedirs(f"{OUT}/models", exist_ok=True); os.makedirs(f"{OUT}/clients", exist_ok=True)
SKIP = re.compile(r"^(ApiResponseOf.*|HttpValidationProblemDetails|ApiError|PagedResultOf.*)$")

def camel(s): return s[0].lower()+s[1:]
def kebab(s): return s.lower()

def base(name, schemas):
    m = re.match(r"^(.*?)(\d+)$", name)
    return m.group(1) if m and m.group(1) in schemas else name

def ts(s, schemas, refs):
    if s is None: return "unknown"
    if "$ref" in s:
        n = base(s["$ref"].split("/")[-1], schemas)
        m = re.match(r"^PagedResultOf(.+)$", n)
        if m:
            inner = base(m.group(1), schemas); refs.add(inner); return f"PagedResult<{inner}>"
        m = re.match(r"^IReadOnlyListOf(.+)$", n)
        if m:
            inner = base(m.group(1), schemas); refs.add(inner); return f"{inner}[]"
        refs.add(n); return n
    t = s.get("type")
    if isinstance(t, list): t = [x for x in t if x != "null"][0] if [x for x in t if x!="null"] else "null"
    if t == "array": r = f"{ts(s.get('items'), schemas, refs)}[]"
    elif t in ("integer","number"): r = "number"
    elif t == "boolean": r = "boolean"
    elif t == "string": r = "string"
    elif t == "object" or "properties" in s or "additionalProperties" in s:
        if "additionalProperties" in s and not s.get("properties"):
            r = f"Record<string, {ts(s['additionalProperties'], schemas, refs) if isinstance(s['additionalProperties'], dict) else 'unknown'}>"
        else: r = "Record<string, unknown>"
    else: r = "unknown"
    if s.get("nullable"): r += " | null"
    return r

def model_file(svc, d):
    schemas = d["components"]["schemas"]
    lines = ["// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.",
             "import { PagedResult } from '../api-types';", ""]
    for name in sorted(schemas):
        if SKIP.match(name) or base(name, schemas) != name or name.startswith("IReadOnlyListOf"): continue
        s = schemas[name]
        req = set(s.get("required", []))
        lines.append(f"export interface {name} {{")
        for p, ps in s.get("properties", {}).items():
            opt = "" if p in req else "?"
            lines.append(f"  {p}{opt}: {ts(ps, schemas, set())};")
        lines.append("}"); lines.append("")
    return "\n".join(lines)

RENAME = {
  "PostAuthRefresh": "refresh", "PostAuthLogout": "logout", "PostAuthRegister": "register",
  "PostAuthConfirmEmail": "confirmEmail", "PostAuthResendConfirmation": "resendConfirmation",
  "PostAuthForgotPassword": "forgotPassword", "PostAuthResetPassword": "resetPassword",
  "PostAuthChangePassword": "changePassword", "GetAuthMe": "me", "GetAuthTwoFactor": "getTwoFactorSetup",
  "PostAuthTwoFactorEnable": "enableTwoFactor", "PostAuthTwoFactorDisable": "disableTwoFactor",
  "PostAuthTwoFactorRecoveryCodes": "regenerateRecoveryCodes", "GetUsers": "listUsers", "PostUsers": "createUser",
  "PutUsersById": "updateUser", "DeleteUsersById": "deleteUser", "PutUsersByIdRoles": "setUserRoles",
  "PostUsersByIdUnlock": "unlockUser", "PostUsersByIdRevokeSessions": "revokeUserSessions", "GetRoles": "listRoles",
  "PostRoles": "createRole", "GetRolesById": "getRoleById", "PutRolesById": "updateRole", "DeleteRolesById": "deleteRole",
  "GetPermissions": "listPermissions",
}

def fallback_name(verb, path):
    n = _fallback(verb, path)
    return RENAME.get(n, n)

def _fallback(verb, path):
    segs = [x for x in path.replace("/api/v1/", "").split("/") if x]
    parts = []
    for x in segs:
        if x.startswith("{"):
            parts.append("ById" if x == "{id}" else "")
        else:
            parts.append("".join(w.capitalize() for w in re.split(r"[-_]", x)))
    return verb.capitalize() + "".join(parts)

def client_file(svc, d):
    schemas = d["components"]["schemas"]
    refs = set(); methods = []
    for path, ops in d["paths"].items():
        for verb, o in ops.items():
            opid = o.get("operationId") or fallback_name(verb, path)
            fn = camel(opid)
            pparams = re.findall(r"\{(\w+)\}", path)
            qparams = [x for x in o.get("parameters", []) if x.get("in") == "query"]
            body = o.get("requestBody", {}).get("content", {}).get("application/json", {}).get("schema")
            if "multipart/form-data" in o.get("requestBody", {}).get("content", {}):
                body = {"form": True}
            download = verb == "get" and path.endswith("/content")
            resp = "Blob" if download else "void"
            for code in ("200","201"):
                c = o.get("responses", {}).get(code, {}).get("content", {}).get("application/json")
                if c:
                    env = schemas.get(c["schema"].get("$ref","").split("/")[-1], {})
                    data = env.get("properties", {}).get("data")
                    if data is not None:
                        t = ts(data, schemas, refs).replace(" | null", "")
                        resp = "void" if t in ("unknown", "Record<string, unknown>") else t
                    break
            args = [f"{p}: string" for p in pparams]
            if body is not None:
                args.append("body: FormData" if body == {"form": True} else f"body: {ts(body, schemas, refs).replace(' | null','')}")
            if qparams:
                qt = "; ".join(f"{camel(q['name'])}?: {ts(q.get('schema'), schemas, set()).replace(' | null','')}" for q in qparams)
                args.append(f"query: {{ {qt} }} = {{}}")
            url = "`" + re.sub(r"\{(\w+)\}", r"${encodeURIComponent(\1)}", path) + "`"
            call_args = [url]
            if verb in ("post","put","patch"): call_args.append("body" if body is not None else "{}")
            if qparams: call_args.append("query")
            call = f"this.api.download({', '.join(call_args)})" if download else f"this.api.{verb}<{resp}>({', '.join(call_args)})"
            summary = (o.get("summary") or "").replace("*/","")
            methods.append(f"  /** {verb.upper()} {path}{' - ' + summary if summary else ''} */\n"
                           f"  {fn}({', '.join(args)}): Observable<{resp}> {{\n"
                           f"    return {call};\n  }}\n")
    refs.discard("PagedResult")
    used = sorted(r for r in refs if r not in ("unknown",) and not SKIP.match(r))
    head = ["// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.",
            "import { Injectable, inject } from '@angular/core';",
            "import { Observable } from 'rxjs';",
            "import { ApiClient } from '../api-client';",
            "import { PagedResult } from '../api-types';"]
    if used: head.append(f"import {{ {', '.join(used)} }} from '../models/{kebab(svc)}';")
    head += ["", f"@Injectable({{ providedIn: 'root' }})", f"export class {svc}Client {{", "  private readonly api = inject(ApiClient);", ""]
    return "\n".join(head) + "\n" + "\n".join(methods) + "}\n"

for svc in SVCS:
    d = json.load(open(os.path.join(HERE, "openapi", f"{svc}.json")))
    open(f"{OUT}/models/{kebab(svc)}.ts","w").write(model_file(svc, d))
    open(f"{OUT}/clients/{kebab(svc)}.client.ts","w").write(client_file(svc, d))
print("ok")
