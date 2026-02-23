import { ArrowLeft, TrendingUp } from "lucide-react";
import { Card } from "./ui/card";
import { AttendanceRecord } from "../types";
import { calculateAttendanceStats } from "../lib/mockData";
import { calculateClassStats } from "../lib/dataProcessing";
import { processWeeklyAttendance } from "../lib/dataProcessing";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface StudentStatisticsProps {
  onBack: () => void;
  attendanceRecords: AttendanceRecord[];
}

export function StudentStatistics({
  onBack,
  attendanceRecords,
}: StudentStatisticsProps) {
  const stats = calculateAttendanceStats(attendanceRecords);

  const pieData = [
    { name: "Présent", value: stats.present, color: "#10B981" },
    { name: "Retard", value: stats.late, color: "#F59E0B" },
    { name: "Absent", value: stats.absent, color: "#EF4444" },
  ];

  const weeklyData = processWeeklyAttendance(attendanceRecords);
  const { classAverage, studentRanking } = calculateClassStats(attendanceRecords);

  const avgDuration =
    attendanceRecords
      .filter((r) => r.duration)
      .reduce((acc, r) => acc + (r.duration || 0), 0) /
      (attendanceRecords.filter((r) => r.duration).length || 1); // Avoid division by zero

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col pb-24">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center text-[#6B7280] hover:text-[#1F2937]"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Retour
          </button>
          <h2 className="text-[#1F2937]">Statistiques</h2>
          <div className="w-20" />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        <div className="space-y-4 max-w-2xl mx-auto">
          {/* Key Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <Card className="p-4 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1E40AF] text-white">
              <p className="text-white/80 text-sm mb-1">
                Taux de présence
              </p>
              <p className="text-3xl">
                {stats.attendanceRate}%
              </p>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="h-4 w-4" />
                <span className="text-sm">+5% ce mois</span>
              </div>
            </Card>

            <Card className="p-4 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white">
              <p className="text-white/80 text-sm mb-1">
                Ponctualité
              </p>
              <p className="text-3xl">
                {stats.punctualityRate}%
              </p>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="h-4 w-4" />
                <span className="text-sm">+3% ce mois</span>
              </div>
            </Card>
          </div>

          {/* Pie Chart - Répartition */}
          <Card className="p-4 rounded-xl">
            <h3 className="text-[#1F2937] mb-4">
              Répartition des présences
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name} ${((percent || 0) * 100).toFixed(0)}%`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>

          {/* Bar Chart - Weekly */}
          <Card className="p-4 rounded-xl">
            <h3 className="text-[#1F2937] mb-4">
              Présence hebdomadaire
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={weeklyData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#E5E7EB"
                />
                <XAxis dataKey="day" stroke="#6B7280" />
                <YAxis stroke="#6B7280" />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="present"
                  name="Présent"
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="late"
                  name="Retard"
                  fill="#F59E0B"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="absent"
                  name="Absent"
                  fill="#EF4444"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Additional Stats */}
          <Card className="p-4 rounded-xl">
            <h3 className="text-[#1F2937] mb-4">
              Informations complémentaires
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                <span className="text-[#6B7280]">
                  Temps moyen par cours
                </span>
                <span className="text-[#1F2937]">
                  {Math.round(avgDuration)} min
                </span>
              </div>
              <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                <span className="text-[#6B7280]">
                  Total de cours
                </span>
                <span className="text-[#1F2937]">
                  {stats.total}
                </span>
              </div>
              <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                <span className="text-[#6B7280]">
                  Moyenne de la classe
                </span>
                <span className="text-[#1F2937]">
                  {classAverage}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">
                  Votre classement
                </span>
                <span className="text-[#10B981]">
                  {studentRanking}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
