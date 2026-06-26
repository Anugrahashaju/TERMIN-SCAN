const MOCK_VULNERABILITIES = [
  {
    match: ["openssh", "8.2"],
    cpe_name: "cpe:2.3:a:openbsd:openssh:8.2:*:*:*:*:*:*:*",
    vulnerabilities: [
      {
        cve_id: "CVE-2024-6387",
        cvss_score: 9.8,
        description: "Remote code execution in OpenSSH signal handler paths under specific pre-auth conditions.",
      },
      {
        cve_id: "CVE-2023-38408",
        cvss_score: 8.1,
        description: "Arbitrary code execution risk in OpenSSH agent forwarding with attacker-controlled PKCS#11 libraries.",
      },
      {
        cve_id: "CVE-2021-41617",
        cvss_score: 7.2,
        description: "Privilege escalation exposure in OpenSSH when supplemental groups are mishandled after authentication.",
      },
    ],
  },
  {
    match: ["nginx", "1.18"],
    cpe_name: "cpe:2.3:a:nginx:nginx:1.18.0:*:*:*:*:*:*:*",
    vulnerabilities: [
      {
        cve_id: "CVE-2023-44487",
        cvss_score: 7.5,
        description: "HTTP/2 Rapid Reset denial-of-service condition affecting deployments that expose HTTP/2 endpoints.",
      },
      {
        cve_id: "CVE-2021-23017",
        cvss_score: 7.7,
        description: "Resolver off-by-one vulnerability that can lead to worker crashes or possible memory corruption.",
      },
      {
        cve_id: "CVE-2019-20372",
        cvss_score: 5.3,
        description: "HTTP request processing weakness that may permit request smuggling scenarios in some reverse-proxy setups.",
      },
    ],
  },
  {
    match: ["apache", "2.4.41"],
    cpe_name: "cpe:2.3:a:apache:http_server:2.4.41:*:*:*:*:*:*:*",
    vulnerabilities: [
      {
        cve_id: "CVE-2021-41773",
        cvss_score: 7.5,
        description: "Path traversal and file disclosure in Apache HTTP Server 2.4.49-era configurations.",
      },
      {
        cve_id: "CVE-2021-42013",
        cvss_score: 9.8,
        description: "Remote code execution and path traversal risk in vulnerable Apache HTTP Server CGI setups.",
      },
      {
        cve_id: "CVE-2023-25690",
        cvss_score: 7.5,
        description: "Request smuggling risk when mod_proxy is used with permissive rewrite patterns.",
      },
    ],
  },
];

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[_:/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function getMockVulnerabilities(service, version) {
  const haystack = `${normalize(service)} ${normalize(version)}`;
  const entry = MOCK_VULNERABILITIES.find((item) =>
    item.match.every((token) => haystack.includes(token))
  );

  if (!entry) {
    return [];
  }

  return entry.vulnerabilities.map((row) => ({
    ...row,
    cpe_name: entry.cpe_name,
  }));
}
