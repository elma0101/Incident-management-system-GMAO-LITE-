import { EmployeeProps, MachineProps, EmployeeRole } from '../types';

/**
 * Equipment type to technician specialization mapping
 * Maps equipment types to the technician specializations that can work on them
 */
export const EQUIPMENT_TO_SPECIALIZATION: Record<string, string[]> = {
  // HVAC Equipment - CVCD Technicians
  'CENTRALE TRAITEMENT AIR': ['CVCD', 'HVAC'],
  'CHAUDIERE GAZ': ['CVCD', 'HVAC'],
  'CLIMATISATION': ['CVCD', 'HVAC'],
  'VENTILATION': ['CVCD', 'HVAC'],
  'CHAUDIERE': ['CVCD', 'HVAC'],
  'CTA': ['CVCD', 'HVAC'],
  'RADIATEUR': ['CVCD', 'HVAC'],
  'POMPE CHALEUR': ['CVCD', 'HVAC'],
  'TOUR REFROIDISSEMENT': ['CVCD', 'HVAC'],
  'VENTILATEUR EXTRACTION': ['CVCD', 'HVAC'],
  'ECHANGEUR THERMIQUE': ['CVCD', 'HVAC'],

  // Electrical Equipment - Electrical Technicians
  'TABLEAU ELECTRIQUE': ['Electrical', 'Électricien'],
  'GROUPE ELECTROGENE': ['Electrical', 'Électricien'],
  'TRANSFORMATEUR': ['Electrical', 'Électricien'],
  'ONDULEUR UPS': ['Electrical', 'Électricien'],
  'ECLAIRAGE': ['Electrical', 'Électricien'],
  'TGBT': ['Electrical', 'Électricien'],
  'ARMOIRE ELECTRIQUE': ['Electrical', 'Électricien'],
  'MOTEUR ELECTRIQUE': ['Electrical', 'Électricien'],
  'VARIATEUR': ['Electrical', 'Électricien'],
  'DISJONCTEUR': ['Electrical', 'Électricien'],
  'CELLULE HT': ['Electrical', 'Électricien'],

  // Mechanical/Production Equipment - Production Technicians
  'MACHINE CNC': ['Production', 'Mechanical'],
  'COMPRESSEUR AIR': ['Production', 'Mechanical'],
  'POMPE': ['Production', 'Mechanical'],
  'CONVOYEUR': ['Production', 'Mechanical'],
  'PRESSE HYDRAULIQUE': ['Production', 'Mechanical'],
  'PRESSE INJECTION': ['Production', 'Mechanical'],
  'TOUR': ['Production', 'Mechanical'],
  'FRAISEUSE': ['Production', 'Mechanical'],
  'ROBOT SOUDAGE': ['Production', 'Mechanical'],
  'AUTOMATE': ['Production', 'Electrical'],
  'STATION POMPAGE': ['Production', 'Mechanical'],
  'FOUR INDUSTRIEL': ['Production', 'Mechanical'],

  // Safety Equipment - Safety Specialists
  'SECURITE INCENDIE': ['Safety', 'Sécurité'],
  'ASCENSEUR': ['Safety', 'Sécurité'],
  'DETECTEUR INCENDIE': ['Safety', 'Sécurité'],
  'ALARME': ['Safety', 'Sécurité'],
  'EXTINCTEUR': ['Safety', 'Sécurité'],
  'PORTE COUPE FEU': ['Safety', 'Sécurité'],
  'SYSTEME EVACUATION': ['Safety', 'Sécurité'],

  // Default - General Maintenance (fallback for unknown equipment)
  'DEFAULT': ['Production', 'General', 'Polyvalent']
};

/**
 * Interface for simplified technician matching result
 */
export interface TechnicianMatch {
  employee: EmployeeProps;
  isSpecialized: boolean;
  canWork: boolean;
  specialization: string;
  reasonText: string;
}

/**
 * Get required specializations for a specific equipment type
 */
export function getRequiredSpecializations(equipmentType: string): string[] {
  const normalizedType = equipmentType.toUpperCase();
  return EQUIPMENT_TO_SPECIALIZATION[normalizedType] || EQUIPMENT_TO_SPECIALIZATION.DEFAULT;
}

/**
 * Check if technician can work on specific equipment based on their specializations
 */
export function canTechnicianWorkOnEquipment(
  employee: EmployeeProps,
  equipment: MachineProps
): TechnicianMatch {
  // Only technicians can work on equipment
  if (employee.role !== EmployeeRole.TECHNICIAN) {
    return {
      employee,
      isSpecialized: false,
      canWork: false,
      specialization: employee.role,
      reasonText: `${employee.role} - not qualified for technical maintenance`
    };
  }

  const requiredSpecializations = getRequiredSpecializations(equipment.type);
  const technicianSpecializations = employee.specializations || [];

  // Debug logging (remove in production)
  // console.log('Equipment type:', equipment.type);
  // console.log('Required specializations:', requiredSpecializations);
  // console.log('Technician:', employee.name, 'specializations:', technicianSpecializations);

  // If no specializations are defined, fall back to department/position matching
  let matchingSpecializations: string[] = [];
  let isSpecialized = false;

  if (technicianSpecializations.length > 0) {
    // Use explicit specializations
    matchingSpecializations = requiredSpecializations.filter(required =>
      technicianSpecializations.some(techSpec =>
        techSpec.toLowerCase() === required.toLowerCase()
      )
    );
    isSpecialized = matchingSpecializations.length > 0;
  } else {
    // Fallback to department/position matching for backward compatibility
    const technicianDept = (employee.department || '').toLowerCase();
    const technicianPosition = (employee.position || '').toLowerCase();

    matchingSpecializations = requiredSpecializations.filter(required => {
      const reqLower = required.toLowerCase();
      return technicianDept.includes(reqLower) ||
        technicianPosition.includes(reqLower) ||
        (reqLower === 'cvcd' && (technicianDept.includes('cvcd') || technicianPosition.includes('cvcd'))) ||
        (reqLower === 'electrical' && (technicianDept.includes('electrical') || technicianPosition.includes('électricien'))) ||
        (reqLower === 'électricien' && (technicianDept.includes('electrical') || technicianPosition.includes('électricien')));
    });
    isSpecialized = matchingSpecializations.length > 0;
  }

  // Check if technician has "General" or "Polyvalent" specialization
  const isGeneral = technicianSpecializations.some(spec =>
    ['general', 'polyvalent'].includes(spec.toLowerCase())
  ) || (employee.position || '').toLowerCase().includes('polyvalent');

  let canWork: boolean;
  let reasonText: string;
  let specialization: string;

  if (isSpecialized) {
    canWork = true;
    specialization = matchingSpecializations[0]; // Use the first matching specialization
    reasonText = `Specialized in ${equipment.type} maintenance`;
  } else if (isGeneral) {
    canWork = true;
    specialization = 'General Maintenance';
    reasonText = `General maintenance technician - can assist`;
  } else {
    // For now, let all technicians work but mark them appropriately
    canWork = true;
    specialization = technicianSpecializations[0] || employee.department || 'Technician';
    reasonText = `Can work on ${equipment.type} - may need guidance`;
  }

  // console.log('Result for', employee.name, ':', { isSpecialized, canWork, specialization });

  return {
    employee,
    isSpecialized,
    canWork,
    specialization,
    reasonText
  };
}

/**
 * Filter and sort technicians based on equipment type
 * Returns specialized technicians first, then general maintenance technicians
 */
export function getRecommendedTechnicians(
  employees: EmployeeProps[],
  equipment: MachineProps | null
): TechnicianMatch[] {
  if (!equipment) {
    // If no equipment selected, return all active technicians
    return employees
      .filter(emp => emp.isActive && emp.role === EmployeeRole.TECHNICIAN)
      .map(employee => ({
        employee,
        isSpecialized: false,
        canWork: true,
        specialization: employee.department || employee.position || 'Technician',
        reasonText: 'No equipment selected - general assignment'
      }));
  }

  // Get all active technicians and check if they can work on the equipment
  const technicians = employees
    .filter(emp => emp.isActive && emp.role === EmployeeRole.TECHNICIAN)
    .map(employee => canTechnicianWorkOnEquipment(employee, equipment));
  // Temporarily show all technicians for debugging
  // .filter(match => match.canWork);

  // Sort by specialization (specialized first, then general)
  return technicians.sort((a, b) => {
    // Specialized technicians first
    if (a.isSpecialized && !b.isSpecialized) return -1;
    if (!a.isSpecialized && b.isSpecialized) return 1;

    // Then by efficiency (higher is better)
    const efficiencyDiff = (b.employee.efficiency || 0) - (a.employee.efficiency || 0);
    if (efficiencyDiff !== 0) return efficiencyDiff;

    // Finally by name for consistent ordering
    return a.employee.name.localeCompare(b.employee.name);
  });
}