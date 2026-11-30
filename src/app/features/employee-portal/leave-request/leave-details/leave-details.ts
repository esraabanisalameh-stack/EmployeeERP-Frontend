import { AfterViewInit, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { LeaveRequestDto } from '../../../../models/employee-portal.models';

@Component({
  selector: 'app-leave-details',
  imports: [DatePipe],
  templateUrl: './leave-details.html',
  styleUrl: './leave-details.scss',
})
export class LeaveDetails implements AfterViewInit {
  @Input() request!: LeaveRequestDto;
  @Output() closeDetails = new EventEmitter<void>();

  @ViewChild('heading') heading?: ElementRef<HTMLHeadingElement>;

  ngAfterViewInit(): void {
    this.heading?.nativeElement.focus();
  }

  onClose(): void {
    this.closeDetails.emit();
  }
}
