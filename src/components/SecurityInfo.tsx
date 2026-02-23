import {
  Shield,
  MapPin,
  Eye,
  Clock,
  Smartphone,
  Lock,
  AlertTriangle,
} from "lucide-react";
import { Card } from "./ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "./ui/accordion";
import { Badge } from "./ui/badge";

export function SecurityInfo() {
  return (
    <div className="space-y-4">
      <Card className="p-4 rounded-xl bg-gradient-to-br from-[#2563EB]/5 to-[#60A5FA]/5 border-[#2563EB]/20">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 bg-[#2563EB] rounded-lg flex items-center justify-center">
            <Shield className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-[#1F2937]">
              Système de sécurité avancé
            </h3>
            <p className="text-[#6B7280] text-sm">
              Protection anti-fraude multicouche
            </p>
          </div>
          <Badge className="bg-[#10B981] text-white">
            Actif
          </Badge>
        </div>
      </Card>

      <Accordion
        type="single"
        collapsible
        className="space-y-2"
      >
        <AccordionItem
          value="geolocation"
          className="border-none"
        >
          <Card className="rounded-xl overflow-hidden">
            <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-[#F9FAFB]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#10B981]/10 rounded-lg flex items-center justify-center">
                  <MapPin className="h-5 w-5 text-[#10B981]" />
                </div>
                <div className="text-left">
                  <p className="text-[#1F2937]">
                    Géolocalisation
                  </p>
                  <p className="text-[#6B7280] text-sm">
                    Vérification de présence physique
                  </p>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <div className="pt-2 space-y-2 text-sm text-[#6B7280]">
                <p>
                  Le système vérifie automatiquement que vous
                  êtes dans un rayon de 50 mètres de la salle de
                  classe.
                </p>
                <div className="p-3 bg-[#F9FAFB] rounded-lg space-y-1">
                  <p className="text-[#1F2937]">
                    Comment ça marche :
                  </p>
                  <ul className="space-y-1 ml-4 list-disc">
                    <li>GPS du téléphone activé</li>
                    <li>
                      Comparaison avec la localisation de la
                      salle
                    </li>
                    <li>Validation en temps réel</li>
                  </ul>
                </div>
                <p className="text-[#EF4444] flex items-center gap-2 mt-2">
                  <AlertTriangle className="h-4 w-4" />
                  Impossible de marquer la présence à distance
                </p>
              </div>
            </AccordionContent>
          </Card>
        </AccordionItem>

        <AccordionItem value="liveness" className="border-none">
          <Card className="rounded-xl overflow-hidden">
            <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-[#F9FAFB]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#F59E0B]/10 rounded-lg flex items-center justify-center">
                  <Eye className="h-5 w-5 text-[#F59E0B]" />
                </div>
                <div className="text-left">
                  <p className="text-[#1F2937]">
                    Détection de vivacité
                  </p>
                  <p className="text-[#6B7280] text-sm">
                    Anti-usurpation d'identité
                  </p>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <div className="pt-2 space-y-2 text-sm text-[#6B7280]">
                <p>
                  Cette technologie s'assure qu'une vraie
                  personne se présente, et non une photo ou une
                  vidéo.
                </p>
                <div className="p-3 bg-[#F9FAFB] rounded-lg space-y-1">
                  <p className="text-[#1F2937]">
                    Tests effectués :
                  </p>
                  <ul className="space-y-1 ml-4 list-disc">
                    <li>Mouvement de tête (gauche/droite)</li>
                    <li>Clignement des yeux</li>
                    <li>Analyse de profondeur 3D</li>
                    <li>Détection de lumière ambiante</li>
                  </ul>
                </div>
                <p className="text-[#EF4444] flex items-center gap-2 mt-2">
                  <AlertTriangle className="h-4 w-4" />
                  Les photos et vidéos sont détectées et
                  rejetées
                </p>
              </div>
            </AccordionContent>
          </Card>
        </AccordionItem>

        <AccordionItem value="timing" className="border-none">
          <Card className="rounded-xl overflow-hidden">
            <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-[#F9FAFB]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#2563EB]/10 rounded-lg flex items-center justify-center">
                  <Clock className="h-5 w-5 text-[#2563EB]" />
                </div>
                <div className="text-left">
                  <p className="text-[#1F2937]">
                    Validation temporelle
                  </p>
                  <p className="text-[#6B7280] text-sm">
                    Contrôle des horaires de cours
                  </p>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <div className="pt-2 space-y-2 text-sm text-[#6B7280]">
                <p>
                  La présence ne peut être marquée que pendant
                  les heures officielles du cours.
                </p>
                <div className="p-3 bg-[#F9FAFB] rounded-lg space-y-1">
                  <p className="text-[#1F2937]">
                    Fenêtres autorisées :
                  </p>
                  <ul className="space-y-1 ml-4 list-disc">
                    <li>15 minutes avant le début du cours</li>
                    <li>Pendant toute la durée du cours</li>
                    <li>
                      Synchronisation avec l'emploi du temps
                    </li>
                  </ul>
                </div>
                <p className="text-[#EF4444] flex items-center gap-2 mt-2">
                  <AlertTriangle className="h-4 w-4" />
                  Impossible de marquer la présence en dehors
                  des horaires
                </p>
              </div>
            </AccordionContent>
          </Card>
        </AccordionItem>

        <AccordionItem
          value="phone-usage"
          className="border-none"
        >
          <Card className="rounded-xl overflow-hidden">
            <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-[#F9FAFB]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#EF4444]/10 rounded-lg flex items-center justify-center">
                  <Smartphone className="h-5 w-5 text-[#EF4444]" />
                </div>
                <div className="text-left">
                  <p className="text-[#1F2937]">
                    Détection d'utilisation
                  </p>
                  <p className="text-[#6B7280] text-sm">
                    Monitoring pendant le cours
                  </p>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <div className="pt-2 space-y-2 text-sm text-[#6B7280]">
                <p>
                  L'application détecte si vous utilisez votre
                  téléphone pendant le cours sans autorisation.
                </p>
                <div className="p-3 bg-[#F9FAFB] rounded-lg space-y-1">
                  <p className="text-[#1F2937]">
                    Éléments surveillés :
                  </p>
                  <ul className="space-y-1 ml-4 list-disc">
                    <li>Écran actif pendant le cours</li>
                    <li>Applications ouvertes</li>
                    <li>Durée d'utilisation</li>
                  </ul>
                </div>
              </div>
            </AccordionContent>
          </Card>
        </AccordionItem>

        <AccordionItem value="privacy" className="border-none">
          <Card className="rounded-xl overflow-hidden">
            <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-[#F9FAFB]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#6B7280]/10 rounded-lg flex items-center justify-center">
                  <Lock className="h-5 w-5 text-[#6B7280]" />
                </div>
                <div className="text-left">
                  <p className="text-[#1F2937]">
                    Confidentialité des données
                  </p>
                  <p className="text-[#6B7280] text-sm">
                    Protection RGPD
                  </p>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <div className="pt-2 space-y-2 text-sm text-[#6B7280]">
                <p>
                  Toutes vos données sont protégées et conformes
                  aux réglementations en vigueur.
                </p>
                <div className="p-3 bg-[#F9FAFB] rounded-lg space-y-1">
                  <p className="text-[#1F2937]">Garanties :</p>
                  <ul className="space-y-1 ml-4 list-disc">
                    <li>Données biométriques chiffrées</li>
                    <li>Stockage sécurisé local</li>
                    <li>Pas de partage avec des tiers</li>
                    <li>Droit à l'effacement</li>
                  </ul>
                </div>
              </div>
            </AccordionContent>
          </Card>
        </AccordionItem>
      </Accordion>
    </div>
  );
}