import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface MushroomSighting {
  id?: string;
  image?: string | null;
  mushroomName?: string;
  dateTime: string;
  location: string;
  count: number;
  created_at?: string;
  updated_at?: string;
}

@Injectable({
  providedIn: 'root'
})
export class MushroomSightingService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  createSighting(sighting: MushroomSighting): Observable<MushroomSighting> {
    return this.http.post<MushroomSighting>(this.apiUrl, sighting);
  }

  getAllSightings(): Observable<MushroomSighting[]> {
    return this.http.get<MushroomSighting[]>(this.apiUrl);
  }

  getSighting(id: string): Observable<MushroomSighting> {
    return this.http.get<MushroomSighting>(`${this.apiUrl}/${id}`);
  }

  updateSighting(id: string, sighting: MushroomSighting): Observable<MushroomSighting> {
    return this.http.put<MushroomSighting>(`${this.apiUrl}/${id}`, sighting);
  }

  deleteSighting(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
