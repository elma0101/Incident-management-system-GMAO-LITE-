import { MaterialConsumption, WorkOrder } from '../types';

export class GmaoApi {
  async consumeMaterial(
    workOrderId: string,
    consumption: Omit<MaterialConsumption, 'id' | 'consumedAt' | 'consumedBy'>
  ): Promise<MaterialConsumption> {
    const response = await fetch(`/api/workorders/${workOrderId}/materials/consume`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(consumption),
    });

    if (!response.ok) {
      throw new Error('Failed to consume material');
    }

    return response.json();
  }

  async returnMaterial(
    workOrderId: string,
    materialId: string,
    quantity: number,
    warehouseId: string,
    notes?: string
  ): Promise<MaterialConsumption> {
    const response = await fetch(`/api/workorders/${workOrderId}/materials/${materialId}/return`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        quantity,
        warehouseId,
        notes,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to return material');
    }

    return response.json();
  }
}

export const gmaoApi = new GmaoApi();
