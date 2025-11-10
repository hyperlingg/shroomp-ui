import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MushroomSightingService } from '../services/mushroom-sighting.service';

@Component({
  selector: 'app-mushroom-sighting-wizard',
  templateUrl: './mushroom-sighting-wizard.component.html',
  styleUrls: ['./mushroom-sighting-wizard.component.scss']
})
export class MushroomSightingWizardComponent implements OnInit {
  sightingForm: FormGroup;
  uploadedImage: string | null = null;
  uploadedFileName: string = '';
  isSubmitting = false;
  submitError: string | null = null;

  constructor(
    private fb: FormBuilder,
    private sightingService: MushroomSightingService
  ) {
    this.sightingForm = this.fb.group({
      image: [null],
      mushroomName: [''],
      dateTime: [this.getCurrentDateTime(), Validators.required],
      location: ['', Validators.required],
      count: [1, [Validators.required, Validators.min(1)]]
    });
  }

  ngOnInit(): void {}

  getCurrentDateTime(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.uploadedFileName = file.name;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.uploadedImage = e.target.result;
        this.sightingForm.patchValue({ image: e.target.result });
      };
      reader.readAsDataURL(file);
    }
  }

  removeImage(): void {
    this.uploadedImage = null;
    this.uploadedFileName = '';
    this.sightingForm.patchValue({ image: null });
  }

  onSubmit(): void {
    if (this.sightingForm.valid) {
      this.isSubmitting = true;
      this.submitError = null;

      const sightingData = this.prepareSightingData();
      console.log('Submitting Mushroom Sighting Data:', sightingData);

      this.sightingService.createSighting(sightingData).subscribe({
        next: (response) => {
          console.log('Sighting saved successfully:', response);
          alert(`Sighting recorded successfully!\nID: ${response.id}\nLocation: ${response.location}`);
          this.resetForm();
          this.isSubmitting = false;
        },
        error: (error) => {
          console.error('Error saving sighting:', error);
          this.submitError = error.error?.message || 'Failed to save sighting. Please try again.';
          alert(`Error: ${this.submitError}`);
          this.isSubmitting = false;
        }
      });
    } else {
      alert('Please fill in all required fields');
      this.sightingForm.markAllAsTouched();
    }
  }

  prepareSightingData(): any {
    const formValue = this.sightingForm.value;

    return {
      image: formValue.image,
      mushroomName: formValue.mushroomName,
      dateTime: new Date(formValue.dateTime).toISOString(),
      location: formValue.location,
      count: formValue.count
    };
  }

  resetForm(): void {
    this.sightingForm.reset({
      dateTime: this.getCurrentDateTime(),
      count: 1
    });
    this.uploadedImage = null;
    this.uploadedFileName = '';
  }
}
