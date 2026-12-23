import { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Flex,
  Heading,
  Input,
  NativeSelect,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react";

const API_BASE = "http://localhost:3001/api";

const PROFILES = [
  { role: "TRESORIERE", nom: "Mariama Sow", label: "Trésorière — Mariama Sow", color: "teal" },
  { role: "PRESIDENTE", nom: "Aminata Fall", label: "Présidente — Aminata Fall", color: "purple" },
  { role: "MEMBRE", nom: "Awa Diallo", label: "Membre — Awa Diallo", color: "blue" },
];

export default function App() {
  const [profile, setProfile] = useState(PROFILES[0]);
  const [dashboard, setDashboard] = useState(null);
  const [membres, setMembres] = useState([]);
  const [epargnes, setEpargnes] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [membre, setMembre] = useState("Awa Diallo");
  const [montant, setMontant] = useState("");
  const [referenceRecu, setReferenceRecu] = useState("");
  const [libelle, setLibelle] = useState("");
  const [feedback, setFeedback] = useState(null);

  const authHeaders = {
    "x-user-role": profile.role,
    "x-user-name": profile.nom,
  };

  async function loadData() {
    try {
      const [dashRes, memRes, epRes] = await Promise.all([
        fetch(`${API_BASE}/dashboard`, { headers: authHeaders }),
        fetch(`${API_BASE}/membres`, { headers: authHeaders }),
        fetch(`${API_BASE}/epargnes`, { headers: authHeaders }),
      ]);

      const dashJson = await dashRes.json();
      const memJson = await memRes.json();
      const epJson = await epRes.json();

      if (dashJson.success) setDashboard(dashJson.data);
      if (memJson.success) setMembres(memJson.data);
      if (epJson.success) setEpargnes(epJson.data);

      if (profile.role !== "MEMBRE") {
        const auditRes = await fetch(`${API_BASE}/audit`, { headers: authHeaders });
        const auditJson = await auditRes.json();
        setAuditLogs(auditJson.success ? auditJson.data : []);
      } else {
        setAuditLogs([]);
      }
    } catch {
      setFeedback({ type: "error", text: "Impossible de joindre le serveur backend." });
    }
  }

  useEffect(() => {
    loadData();
    setFeedback(null);
  }, [profile]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);

    try {
      const res = await fetch(`${API_BASE}/epargnes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify({
          membre,
          montant: Number(montant),
          referenceRecu,
          libelle,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: `Erreur ${res.status} : ${json.error}` });
        return;
      }

      setFeedback({
        type: "success",
        text: `Cotisation de ${json.data.montant.toLocaleString("fr-FR")} FCFA enregistrée pour ${json.data.membre} (${json.data.referenceRecu}).`,
      });
      setMontant("");
      setReferenceRecu("");
      setLibelle("");
      loadData();
    } catch {
      setFeedback({ type: "error", text: "Erreur réseau lors de l'enregistrement." });
    }
  }

  return (
    <Box minH="100vh" bg="gray.50" py={8}>
      <Container maxW="container.lg">
        <Stack gap={6}>
          {/* Header */}
          <Card.Root variant="elevated" bg="white" borderRadius="xl">
            <Card.Body>
              <Flex justify="space-between" align="center" wrap="wrap" gap={4}>
                <Box>
                  <Flex align="center" gap={3}>
                    <Heading size="xl" color="teal.700">
                      Caisse Sociale — Femmes Espoir
                    </Heading>
                    <Badge colorPalette={profile.color} size="lg" variant="subtle">
                      {profile.role}
                    </Badge>
                  </Flex>
                  <Text color="gray.600" mt={1} fontSize="sm">
                    Sprint 1 MVP · Gestion transparente des cotisations d'épargne
                  </Text>
                </Box>

                <Box minW="260px">
                  <Text fontSize="xs" fontWeight="bold" color="gray.500" mb={1}>
                    PROFIL SIMULÉ
                  </Text>
                  <NativeSelect.Root size="md">
                    <NativeSelect.Field
                      value={profile.role}
                      onChange={(e) => {
                        const found = PROFILES.find((p) => p.role === e.target.value);
                        if (found) setProfile(found);
                      }}
                    >
                      {PROFILES.map((p) => (
                        <option key={p.role} value={p.role}>
                          {p.label}
                        </option>
                      ))}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Box>
              </Flex>
            </Card.Body>
          </Card.Root>

          {/* KPIs */}
          {dashboard && (
            <SimpleGrid columns={{ base: 1, md: profile.role === "MEMBRE" ? 4 : 3 }} gap={4}>
              <Card.Root bg="white" borderRadius="xl" borderTop="4px solid" borderTopColor="teal.500">
                <Card.Body>
                  <Text fontSize="sm" color="gray.500" fontWeight="medium">
                    Solde global de la caisse
                  </Text>
                  <Heading size="lg" color="gray.800" mt={1}>
                    {dashboard.soldeGlobal.toLocaleString("fr-FR")} FCFA
                  </Heading>
                </Card.Body>
              </Card.Root>

              {profile.role === "MEMBRE" && dashboard.soldePersonnel !== undefined && (
                <Card.Root bg="teal.50" borderRadius="xl" borderTop="4px solid" borderTopColor="teal.600">
                  <Card.Body>
                    <Text fontSize="sm" color="teal.700" fontWeight="medium">
                      Mon solde personnel
                    </Text>
                    <Heading size="lg" color="teal.800" mt={1}>
                      {dashboard.soldePersonnel.toLocaleString("fr-FR")} FCFA
                    </Heading>
                  </Card.Body>
                </Card.Root>
              )}

              <Card.Root bg="white" borderRadius="xl" borderTop="4px solid" borderTopColor="blue.500">
                <Card.Body>
                  <Text fontSize="sm" color="gray.500" fontWeight="medium">
                    Nombre de cotisations
                  </Text>
                  <Heading size="lg" color="gray.800" mt={1}>
                    {dashboard.nombreCotisations}
                  </Heading>
                </Card.Body>
              </Card.Root>

              <Card.Root bg="white" borderRadius="xl" borderTop="4px solid" borderTopColor="purple.500">
                <Card.Body>
                  <Text fontSize="sm" color="gray.500" fontWeight="medium">
                    Membres actives
                  </Text>
                  <Heading size="lg" color="gray.800" mt={1}>
                    {dashboard.nombreMembresActives}
                  </Heading>
                </Card.Body>
              </Card.Root>
            </SimpleGrid>
          )}

          {/* Formulaire Trésorière */}
          {profile.role === "TRESORIERE" && (
            <Card.Root bg="white" borderRadius="xl">
              <Card.Header>
                <Heading size="md" color="teal.700">
                  Enregistrer une cotisation
                </Heading>
              </Card.Header>
              <Card.Body>
                <form onSubmit={handleSubmit}>
                  <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap={4}>
                    <Box>
                      <Text fontSize="sm" fontWeight="medium" mb={1}>
                        Membre
                      </Text>
                      <NativeSelect.Root>
                        <NativeSelect.Field
                          value={membre}
                          onChange={(e) => setMembre(e.target.value)}
                        >
                          {membres.map((m) => (
                            <option key={m.id} value={m.nom}>
                              {m.nom}
                            </option>
                          ))}
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                      </NativeSelect.Root>
                    </Box>

                    <Box>
                      <Text fontSize="sm" fontWeight="medium" mb={1}>
                        Montant (FCFA)
                      </Text>
                      <Input
                        type="number"
                        value={montant}
                        onChange={(e) => setMontant(e.target.value)}
                        placeholder="Ex: 10000"
                        required
                      />
                    </Box>

                    <Box>
                      <Text fontSize="sm" fontWeight="medium" mb={1}>
                        Référence de reçu
                      </Text>
                      <Input
                        type="text"
                        value={referenceRecu}
                        onChange={(e) => setReferenceRecu(e.target.value)}
                        placeholder="Ex: REC-2026-003"
                        required
                      />
                    </Box>

                    <Box>
                      <Text fontSize="sm" fontWeight="medium" mb={1}>
                        Libellé (optionnel)
                      </Text>
                      <Input
                        type="text"
                        value={libelle}
                        onChange={(e) => setLibelle(e.target.value)}
                        placeholder="Cotisation mensuelle"
                      />
                    </Box>
                  </SimpleGrid>

                  <Flex justify="flex-end" mt={4}>
                    <Button type="submit" colorPalette="teal" size="md">
                      Enregistrer la cotisation
                    </Button>
                  </Flex>
                </form>

                {feedback && (
                  <Alert.Root
                    status={feedback.type === "success" ? "success" : "error"}
                    mt={4}
                    borderRadius="md"
                  >
                    <Alert.Indicator />
                    <Alert.Title>{feedback.text}</Alert.Title>
                  </Alert.Root>
                )}
              </Card.Body>
            </Card.Root>
          )}

          {/* Historique des cotisations */}
          <Card.Root bg="white" borderRadius="xl">
            <Card.Header>
              <Heading size="md" color="teal.700">
                {profile.role === "MEMBRE"
                  ? "Mes cotisations d'épargne"
                  : "Historique complet des cotisations"}
              </Heading>
            </Card.Header>
            <Card.Body overflowX="auto">
              <Table.Root size="sm" striped>
                <Table.Header>
                  <Table.Row>
                    <Table.ColumnHeader>Date</Table.ColumnHeader>
                    <Table.ColumnHeader>Membre</Table.ColumnHeader>
                    <Table.ColumnHeader>Montant</Table.ColumnHeader>
                    <Table.ColumnHeader>Référence</Table.ColumnHeader>
                    <Table.ColumnHeader>Libellé</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {epargnes.map((ep) => (
                    <Table.Row key={ep.id}>
                      <Table.Cell>{new Date(ep.date).toLocaleDateString("fr-FR")}</Table.Cell>
                      <Table.Cell fontWeight="medium">{ep.membre}</Table.Cell>
                      <Table.Cell fontWeight="bold" color="teal.700">
                        {ep.montant.toLocaleString("fr-FR")} FCFA
                      </Table.Cell>
                      <Table.Cell>
                        <Badge variant="outline">{ep.referenceRecu}</Badge>
                      </Table.Cell>
                      <Table.Cell color="gray.600">{ep.libelle}</Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            </Card.Body>
          </Card.Root>

          {/* Journal d'audit */}
          {profile.role !== "MEMBRE" && (
            <Card.Root bg="white" borderRadius="xl">
              <Card.Header>
                <Heading size="md" color="teal.700">
                  Journal d'audit (immuable)
                </Heading>
              </Card.Header>
              <Card.Body overflowX="auto">
                <Table.Root size="sm" striped>
                  <Table.Header>
                    <Table.Row>
                      <Table.ColumnHeader>Horodatage</Table.ColumnHeader>
                      <Table.ColumnHeader>Acteur</Table.ColumnHeader>
                      <Table.ColumnHeader>Action</Table.ColumnHeader>
                      <Table.ColumnHeader>Membre</Table.ColumnHeader>
                      <Table.ColumnHeader>Montant</Table.ColumnHeader>
                      <Table.ColumnHeader>Référence</Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {auditLogs.map((log) => (
                      <Table.Row key={log.id}>
                        <Table.Cell>{new Date(log.horodatage).toLocaleString("fr-FR")}</Table.Cell>
                        <Table.Cell>
                          {log.acteur}{" "}
                          <Badge size="xs" colorPalette="gray">
                            {log.roleActeur}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell>{log.action}</Table.Cell>
                        <Table.Cell fontWeight="medium">{log.cibleMembre}</Table.Cell>
                        <Table.Cell fontWeight="bold">
                          {log.montant.toLocaleString("fr-FR")} FCFA
                        </Table.Cell>
                        <Table.Cell>
                          <Badge variant="outline">{log.referenceRecu}</Badge>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Card.Body>
            </Card.Root>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
